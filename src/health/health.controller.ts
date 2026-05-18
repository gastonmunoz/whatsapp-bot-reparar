import { Controller, Get } from '@nestjs/common';
import { StateService } from '../state/state.service';

const BOOT_AT = new Date().toISOString();
const BOOT_MS = Date.now();

@Controller()
export class HealthController {
  constructor(private readonly state: StateService) {}

  @Get()
  health(): Record<string, unknown> {
    return {
      ok: true,
      bot: 'ReparAR',
      slug: 'reparar',
      office:
        'Handyman virtual - diagnostico de arreglos del hogar por foto y semaforo de riesgo',
      version: '0.1.0',
      uptime_seconds: Math.floor((Date.now() - BOOT_MS) / 1000),
      active_phones_in_memory: this.state.activePhones(),
      deployed_at: BOOT_AT,
    };
  }
}
