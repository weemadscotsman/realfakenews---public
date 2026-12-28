// Clean re-export bridge for check-api-status
export {
  checkNimStatus,
  checkDeepSeekStatus,
  getActiveProvider,
  isSafetyGuardEnabled,
  probeLiveRoles,
} from './shared';
export { getRoleConfig } from './nim-client';
