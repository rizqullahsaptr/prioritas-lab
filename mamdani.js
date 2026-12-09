'use strict';

const Mamdani = (() => {
  const variables = {
    computers: {
      label: 'Komputer terdampak', unit: 'unit', min: 1, max: 30,
      sets: [
        { label: 'Sedikit', points: [1, 1, 5, 11] },
        { label: 'Sedang', points: [5, 14, 23] },
        { label: 'Banyak', points: [17, 23, 30, 30] }
      ]
    },
    hours: {
      label: 'Waktu menuju praktikum', unit: 'jam', min: 0, max: 48,
      sets: [
        { label: 'Segera', points: [0, 0, 2, 6] },
        { label: 'Dekat', points: [2, 12, 24] },
        { label: 'Masih lama', points: [12, 30, 48, 48] }
      ]
    },
    priority: {
      label: 'Skor prioritas', unit: 'poin', min: 0, max: 100,
      sets: [
        { label: 'Rendah', points: [0, 0, 20, 40] },
        { label: 'Sedang', points: [25, 50, 75] },
        { label: 'Tinggi', points: [60, 80, 100, 100] }
      ]
    }
  };

  // Kolom mengikuti urutan waktu pada tabel aturan, dari masih lama ke segera.
  const matrix = [[0, 0, 1], [0, 1, 2], [1, 2, 2]];
  const ruleBase = matrix.flatMap((row, computerSet) => row.map((prioritySet, column) => ({
    id: computerSet * 3 + column + 1, computerSet, timeSet: 2 - column, prioritySet
  })));

  function membership(value, points) {
    const [a, b] = points;
    const c = points.length === 3 ? b : points[2];
    const d = points.at(-1);
    if (value < a || value > d) return 0;
    if (value >= b && value <= c) return 1;
    if (value < b) return (value - a) / (b - a);
    return (d - value) / (d - c);
  }

  const samplesPerPoint = 10;
  const step = 1 / samplesPerPoint;
  const sampleCount = variables.priority.max * samplesPerPoint + 1;
  const outputCurves = variables.priority.sets.map(set =>
    Array.from({ length: sampleCount }, (_, index) => membership(index / samplesPerPoint, set.points))
  );

  function evaluate(computers, hours) {
    if (!Number.isInteger(computers) || computers < variables.computers.min || computers > variables.computers.max) {
      throw new RangeError('Jumlah komputer harus berupa bilangan bulat dari 1 sampai 30 unit.');
    }
    if (!Number.isFinite(hours) || hours < variables.hours.min || hours > variables.hours.max) {
      throw new RangeError('Waktu menuju praktikum harus antara 0 dan 48 jam.');
    }

    const computerDegrees = variables.computers.sets.map(set => membership(computers, set.points));
    const timeDegrees = variables.hours.sets.map(set => membership(hours, set.points));
    const rules = ruleBase.map(rule => ({
      ...rule, alpha: Math.min(computerDegrees[rule.computerSet], timeDegrees[rule.timeSet])
    }));
    const heights = [0, 0, 0];
    for (const rule of rules) heights[rule.prioritySet] = Math.max(heights[rule.prioritySet], rule.alpha);

    const aggregate = [];
    let totalMembership = 0;
    let weightedTotal = 0;
    for (let index = 0; index < sampleCount; index++) {
      // Menggabungkan aturan berkategori sama sebelum clipping memberi hasil MIN/MAX yang sama.
      const degree = Math.max(...outputCurves.map((curve, setIndex) => Math.min(curve[index], heights[setIndex])));
      aggregate.push(degree);
      totalMembership += degree;
      weightedTotal += (index / samplesPerPoint) * degree;
    }
    if (totalMembership === 0) throw new Error('Tidak ada aturan aktif. Periksa fungsi keanggotaan.');
    return { score: weightedTotal / totalMembership, computerDegrees, timeDegrees, rules, aggregate, totalMembership, weightedTotal };
  }

  return { variables, ruleBase, membership, evaluate, step };
})();

if (typeof module !== 'undefined') module.exports = Mamdani;
