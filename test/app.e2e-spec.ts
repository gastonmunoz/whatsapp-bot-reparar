import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { createHmac } from 'crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';

const SECRET = 'test-webhook-secret';

function sign(rawBody: string): string {
  return createHmac('sha256', SECRET).update(rawBody).digest('hex');
}

describe('ReparAR bot (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.KAPSO_WEBHOOK_SECRET = SECRET;
    delete process.env.ANTHROPIC_API_KEY;
    delete process.env.KAPSO_API_KEY;

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication({ rawBody: true });
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET / returns health with ok: true', async () => {
    const res = await request(app.getHttpServer()).get('/').expect(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.bot).toBe('ReparAR');
    expect(res.body.slug).toBe('reparar');
  });

  it('POST /api/webhook returns 200 with a valid HMAC signature', async () => {
    const payload = JSON.stringify({
      event: 'message.received',
      data: {
        message: {
          id: 'msg-e2e-1',
          from: '+5491150000001',
          type: 'text',
          text: { body: 'hola, se me tapo la pileta' },
        },
      },
    });
    const res = await request(app.getHttpServer())
      .post('/api/webhook')
      .set('Content-Type', 'application/json')
      .set('x-kapso-signature', sign(payload))
      .send(payload)
      .expect(200);
    expect(res.body.ok).toBe(true);
  });

  it('POST /api/webhook returns 401 with an invalid HMAC signature', async () => {
    const payload = JSON.stringify({
      event: 'message.received',
      data: {
        message: {
          id: 'msg-e2e-2',
          from: '+5491150000002',
          type: 'text',
          text: { body: 'hola' },
        },
      },
    });
    await request(app.getHttpServer())
      .post('/api/webhook')
      .set('Content-Type', 'application/json')
      .set('x-kapso-signature', 'deadbeefdeadbeef')
      .send(payload)
      .expect(401);
  });

  it('POST /api/test returns a non-empty bot_response', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/test')
      .send({
        phone: '+5491150000003',
        message: 'hola, me gotea la canilla de la cocina',
      })
      .expect(200);
    expect(res.body.ok).toBe(true);
    expect(typeof res.body.bot_response).toBe('string');
    expect(res.body.bot_response.length).toBeGreaterThan(0);
    expect(res.body.intent_detected).toBeDefined();
  });
});
