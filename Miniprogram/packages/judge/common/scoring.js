function round(value, decimals) {
  const digits = Number.isInteger(decimals) ? decimals : 2
  return Number(Number(value || 0).toFixed(digits))
}

function deductionTicks(rule, level) {
  if (!level || level === 'none' || !rule.deductions) return 0
  if (level === 'mild') return Number(rule.deductions.mildTick || 0)
  if (level === 'moderate') return Number(rule.deductions.moderateTick || 0)
  return Number(rule.deductions.severeTick || 0)
}

function evaluateCard(rule, context, input) {
  const scale = Number(rule.scale) || 1
  const dimensions = rule.dimensions || []
  const weight = dimensions.reduce(function (sum, d) {
    return sum + Number(d.weight || 0)
  }, 0) || 1
  const decimals = rule.decimals
  if (rule.mode === 'audition') {
    const rows = (input.athletes || []).map(function (athlete) {
      let numerator = 0
      dimensions.forEach(function (d) {
        numerator += Number(athlete.values[d.key] || 0) * Number(d.weight || 0)
      })
      return { breakerId: athlete.breakerId, score: round(numerator / (scale * weight), decimals) }
    })
    return { mode: 'audition', rows: rows }
  }
  if (rule.mode === 'versus') {
    const count = dimensions.length || 1
    const denominator = scale * weight
    let redNumerator = 0
    let blueNumerator = 0
    dimensions.forEach(function (d) {
      const tick = Number(input.dimensions[d.key] || 0)
      if (tick < 0) redNumerator += -tick * Number(d.weight || 0) * count
      if (tick > 0) blueNumerator += tick * Number(d.weight || 0) * count
    })
    const redDed = deductionTicks(rule, input.redDeduction)
    const blueDed = deductionTicks(rule, input.blueDeduction)
    const redRaw = (redNumerator - redDed * weight) / denominator
    const blueRaw = (blueNumerator - blueDed * weight) / denominator
    const marginRaw = blueRaw - redRaw
    const margin = round(marginRaw, decimals)
    let outcome = 'tie'
    if (marginRaw > 0) outcome = 'blue'
    else if (marginRaw < 0) outcome = 'red'
    return {
      mode: 'versus',
      redBreakerId: context.redBreakerId,
      blueBreakerId: context.blueBreakerId,
      redScore: round(redRaw, decimals),
      blueScore: round(blueRaw, decimals),
      margin: margin,
      outcome: outcome
    }
  }
  return { mode: 'vote', breakerId: input.breakerId || '' }
}

function clampTick(value, min, max) {
  return Math.max(Number(min), Math.min(Number(max), Number(value)))
}

function snapTick(value, min, max, step) {
  const base = Number(min)
  const size = Number(step) || 1
  const steps = Math.round((Number(value) - base) / size)
  return clampTick(base + steps * size, min, max)
}

module.exports = {
  evaluateCard,
  deductionTicks,
  clampTick,
  snapTick,
  round
}
