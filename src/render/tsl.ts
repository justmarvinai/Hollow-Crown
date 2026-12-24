// three's shading language is a graph built at runtime. Its published types reject much valid code and slow the
// compiler down, so shader code uses it untyped. Everything outside shaders stays strictly typed.
/* eslint-disable */
import * as raw from 'three/tsl';
export const T = raw as any;
export type Node = any;
const { float, saturate, vec3, pow } = T;
/** smoothstep that is well defined for reversed edges (GLSL's is not) */
export const sst = (a: Node, b: Node, x: Node): Node => { const t = saturate(float(x).sub(a).div(float(b).sub(a))); return t.mul(t).mul(float(3).sub(t.mul(2))); };
export const lin = (c: Node): Node => pow(c, vec3(2.2));
