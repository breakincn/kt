export interface ExactNumber {
  num: string
  den: string
}

export interface Rational {
  n: bigint
  d: bigint
}

function abs(value: bigint): bigint {
  return value < 0n ? -value : value
}

function gcd(a: bigint, b: bigint): bigint {
  let x = abs(a)
  let y = abs(b)
  while (y !== 0n) {
    const remainder = x % y
    x = y
    y = remainder
  }
  return x === 0n ? 1n : x
}

export function rational(numerator: bigint | number, denominator: bigint | number = 1n): Rational {
  let n = BigInt(numerator)
  let d = BigInt(denominator)
  if (d === 0n) throw new Error('分母不能为 0')
  if (d < 0n) {
    n = -n
    d = -d
  }
  const divisor = gcd(n, d)
  return { n: n / divisor, d: d / divisor }
}

export function addRational(a: Rational, b: Rational): Rational {
  return rational(a.n * b.d + b.n * a.d, a.d * b.d)
}

export function subtractRational(a: Rational, b: Rational): Rational {
  return rational(a.n * b.d - b.n * a.d, a.d * b.d)
}

export function divideRational(value: Rational, divisor: number | bigint): Rational {
  return rational(value.n, value.d * BigInt(divisor))
}

export function compareRational(a: Rational, b: Rational): number {
  const left = a.n * b.d
  const right = b.n * a.d
  if (left === right) return 0
  return left > right ? 1 : -1
}

export function roundRational(value: Rational, decimals: number): number {
  const factor = 10n ** BigInt(decimals)
  const negative = value.n < 0n
  const numerator = abs(value.n) * factor
  const quotient = (numerator * 2n + value.d) / (value.d * 2n)
  const result = Number(quotient) / Number(factor)
  return negative ? -result : result
}

export function toExactNumber(value: Rational): ExactNumber {
  return { num: value.n.toString(), den: value.d.toString() }
}

export function fromExactNumber(value: ExactNumber): Rational {
  return rational(BigInt(value.num), BigInt(value.den))
}
