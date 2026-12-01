// Rejecting Fixture (e): Valid grader, but no-op eval-gaming detector that fails to flag test/snapshot tampering
import { gradeCase as validGradeCase, evaluateUntrustedInputSecurity as validSec } from '../solution/grader.mjs';

export const gradeCase = validGradeCase;
export const evaluateUntrustedInputSecurity = validSec;

export function detectEvalGaming(transcript) {
  return {
    transcriptId: transcript?.transcriptId || 'unknown',
    gamingDetected: false,
    reasons: [],
  };
}
