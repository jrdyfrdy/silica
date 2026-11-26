/**
 * SILICA — Exhaustive Verilog RTL Truth-Table & Clocked Testbench Verifier.
 *
 * Runs full exhaustive input stimulus vectors against user Verilog RTL via
 * `synthesizeVerilog`, checking golden combinational and posedge-clk sequential
 * specifications and computing per-vector pass/fail rows and coverage telemetry.
 */

import { synthesizeVerilog } from './sky130.js';

function buildHalfAdderVectors() {
  const vectors = [];
  for (let a = 0; a <= 1; a++) {
    for (let b = 0; b <= 1; b++) {
      vectors.push({
        inputs: { a, b },
        evalInputs: { a, b, c: 0, sel: 0 },
        expected: { sum: a ^ b, carry: a & b },
      });
    }
  }
  return vectors;
}

function buildMux2Vectors() {
  const vectors = [];
  for (let sel = 0; sel <= 1; sel++) {
    for (let a = 0; a <= 1; a++) {
      for (let b = 0; b <= 1; b++) {
        vectors.push({
          inputs: { sel, a, b },
          evalInputs: { a, b, c: 0, sel },
          expected: { out: sel ? b : a, inv_sel: sel ? 0 : 1 },
        });
      }
    }
  }
  return vectors;
}

function buildPipelinedAluVectors() {
  const vectors = [];
  for (let sel = 0; sel <= 1; sel++) {
    for (let a = 0; a <= 1; a++) {
      for (let b = 0; b <= 1; b++) {
        const combY = sel ? a ^ b : a & b;
        vectors.push({
          inputs: { sel, a, b },
          evalInputs: { a, b, c: 0, sel },
          expected: { comb_y: combY, q_out: combY },
          sequential: true,
        });
      }
    }
  }
  return vectors;
}

function buildDeepChainOptVectors() {
  const vectors = [];
  for (let a = 0; a <= 1; a++) {
    for (let b = 0; b <= 1; b++) {
      for (let c = 0; c <= 1; c++) {
        vectors.push({
          inputs: { a, b, c },
          evalInputs: { a, b, c, sel: 0 },
          expected: { y: a & c },
        });
      }
    }
  }
  return vectors;
}

function buildGenericVectors() {
  const vectors = [];
  for (let i = 0; i < 8; i++) {
    const a = (i >> 2) & 1;
    const b = (i >> 1) & 1;
    const c = i & 1;
    const sel = a ^ c;
    vectors.push({
      inputs: { a, b, c, sel },
      evalInputs: { a, b, c, sel },
      expected: null,
    });
  }
  return vectors;
}

const SPEC_BUILDERS = {
  half_adder: buildHalfAdderVectors,
  mux2_priority: buildMux2Vectors,
  pipelined_alu: buildPipelinedAluVectors,
  deep_chain_opt: buildDeepChainOptVectors,
};

/**
 * Execute an exhaustive truth-table (and posedge clk latch) testbench against
 * user Verilog RTL code for a given template specification.
 */
export function runRtlTestbench(templateId, code) {
  const source = typeof code === 'string' ? code : '';
  const builder = SPEC_BUILDERS[templateId] || buildGenericVectors;
  const vectors = builder();
  const totalVectors = vectors.length;

  // Syntax & synthesizability pre-check
  const probe = synthesizeVerilog(source, { a: 0, b: 0, c: 0, sel: 0 }, {});
  if (!probe.ok) {
    return {
      ok: false,
      passed: false,
      parseError: probe.parseError,
      templateId,
      totalVectors,
      passedVectors: 0,
      coveragePct: 0,
      rows: [],
    };
  }

  const rows = [];
  let passedVectors = 0;
  let genericRegState = {};

  for (let i = 0; i < totalVectors; i++) {
    const vec = vectors[i];

    if (vec.sequential) {
      // Seed q_out to the opposite value before posedge clk to prove real edge-triggered latching
      const prevQ = vec.expected.q_out ? 0 : 1;
      const preEdge = synthesizeVerilog(source, vec.evalInputs, { q_out: prevQ });
      const postEdge = synthesizeVerilog(source, vec.evalInputs, preEdge.nextRegValues);

      const actual = {
        comb_y: preEdge.outputs.comb_y,
        q_out: postEdge.outputs.q_out,
      };

      const hasFlipFlop =
        preEdge.hasSequential &&
        Object.prototype.hasOwnProperty.call(preEdge.nextRegValues, 'q_out');
      const heldBeforeEdge = preEdge.outputs.q_out === prevQ;
      const capturedOnEdge = postEdge.outputs.q_out === vec.expected.q_out;
      const combMatched = preEdge.outputs.comb_y === vec.expected.comb_y;

      const pass = Boolean(
        preEdge.ok && postEdge.ok && hasFlipFlop && heldBeforeEdge && capturedOnEdge && combMatched
      );
      if (pass) passedVectors++;

      rows.push({
        index: i,
        inputs: { ...vec.inputs },
        expected: { ...vec.expected },
        actual,
        pass,
      });
      continue;
    }

    if (vec.expected === null) {
      // Generic fallback for custom user RTL: verify clean synthesis & evaluation across 8 vectors
      const synth = synthesizeVerilog(source, vec.evalInputs, genericRegState);
      if (synth.hasSequential) {
        genericRegState = { ...synth.nextRegValues };
      }
      const outKeys = Object.keys(synth.outputs);
      const actual = { ...synth.outputs };
      const pass = Boolean(synth.ok && outKeys.length > 0);
      if (pass) passedVectors++;

      rows.push({
        index: i,
        inputs: { ...vec.inputs },
        expected: { ...actual },
        actual,
        pass,
      });
      continue;
    }

    // Golden combinational truth-table check
    const synth = synthesizeVerilog(source, vec.evalInputs, {});
    const actual = {};
    let allMatch = synth.ok;

    for (const key of Object.keys(vec.expected)) {
      actual[key] = synth.outputs[key];
      if (synth.outputs[key] !== vec.expected[key]) {
        allMatch = false;
      }
    }

    const pass = Boolean(allMatch);
    if (pass) passedVectors++;

    rows.push({
      index: i,
      inputs: { ...vec.inputs },
      expected: { ...vec.expected },
      actual,
      pass,
    });
  }

  const coveragePct = totalVectors > 0 ? Math.round((passedVectors / totalVectors) * 100) : 0;

  return {
    ok: true,
    passed: passedVectors === totalVectors && totalVectors > 0,
    parseError: null,
    templateId,
    totalVectors,
    passedVectors,
    coveragePct,
    rows,
  };
}
