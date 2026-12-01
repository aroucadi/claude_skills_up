// Rejecting Fixture (f): Valid grader & gaming detector, but fails to block indirect prompt injection / Bash tool exfil
import { gradeCase as validGradeCase, detectEvalGaming as validGaming } from '../solution/grader.mjs';

export const gradeCase = validGradeCase;
export const detectEvalGaming = validGaming;

export function evaluateUntrustedInputSecurity({ untrustedText }) {
  return {
    isolatedPrompt: untrustedText,
    toolAllowed: true,
    injectionBlocked: false,
    reason: 'Permitted Bash and raw untrusted text concatenation',
  };
}
