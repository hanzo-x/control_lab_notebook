import type { JointInput, JointMetrics, MultiJointMetrics, TrackingOptions } from '@/lib/types';
import { analyzeTracking } from '@/lib/metrics/tracking';

export function analyzeJoints(joints: JointInput[], opts?: TrackingOptions): MultiJointMetrics {
  const perJoint: JointMetrics[] = [];
  let worst: JointMetrics | undefined;
  for (const { name, series } of joints) {
    const { t, ref, y } = series;
    if (ref === undefined || y === undefined) continue;
    const metrics = analyzeTracking(t, ref, y, opts);
    if (metrics.notes.some(({ code }) => code === 'INVALID_DATA' || code === 'NUMERIC_OVERFLOW')) continue;

    const joint = { name, metrics };
    perJoint.push(joint);
    if (worst === undefined || metrics.rmse > worst.metrics.rmse) worst = joint;
  }

  if (worst === undefined) {
    return { perJoint, worstJointByRmse: null, rmseOverall: null };
  }

  const maxRmse = worst.metrics.rmse;
  let sum = 0;
  if (maxRmse > 0) {
    for (const { metrics } of perJoint) sum += (metrics.rmse / maxRmse) ** 2;
  }
  return {
    perJoint,
    worstJointByRmse: worst.name,
    rmseOverall: maxRmse * Math.sqrt(sum / perJoint.length),
  };
}
