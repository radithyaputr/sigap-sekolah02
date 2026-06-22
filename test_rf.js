import { RandomForestClassifier } from 'ml-random-forest';
import { generateDataset, extractFeatures } from './src/data/dataset.js';

const dataset = generateDataset(3000, 42);
const xTrain = dataset.map(extractFeatures);
const yTrain = dataset.map(s => s.label);

const rf = new RandomForestClassifier({
  nEstimators: 30,
  maxFeatures: 0.7,
  seed: 42
});

rf.train(xTrain, yTrain);

const adit = {
  kehadiran: 100,
  nilaiRataRata: 96,
  nilaiTurun: false,
  jumlahPelanggaran: 0,
  kondisiEkonomi: 1,
  penerimaKIP: false,
  jarakRumahKm: 3,
  pendidikanOrtu: 2,
  statusOrtu: 'lengkap',
  jumlahSaudara: 1
};

const aditFeatures = [
  adit.kehadiran,
  adit.nilaiRataRata,
  adit.nilaiTurun ? 1 : 0,
  adit.jumlahPelanggaran,
  adit.kondisiEkonomi,
  adit.penerimaKIP ? 1 : 0,
  adit.jarakRumahKm,
  adit.pendidikanOrtu,
  adit.statusOrtu === 'yatim_piatu' ? 3 : adit.statusOrtu === 'single_parent' ? 2 : 1,
  adit.jumlahSaudara
];

console.log('Adit Features:', aditFeatures);
const pred = rf.predict([aditFeatures]);
console.log('Final Prediction:', pred);

const predictions = [];
for (const tree of rf.estimators) {
  predictions.push(tree.predict([aditFeatures])[0]);
}

const votes = [0, 0, 0];
predictions.forEach(p => {
  if (p >= 0 && p <= 2) votes[p]++;
});

console.log('Votes:', votes);
const skorRisiko = (votes[1] * 50 + votes[2] * 100) / 30;
console.log('Skor Risiko:', skorRisiko);
