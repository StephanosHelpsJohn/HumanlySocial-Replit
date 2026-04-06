import { seedDummyData } from "./server/seedData.js";
import { performance } from "perf_hooks";
import { storage } from "./server/storage.js";

// Mock storage methods to simulate 50ms I/O delay
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const mockMethods = [
  'createOrganization',
  'getAllUsers',
  'createUserOrganization',
  'createCreator',
  'createAnalyticsMetric',
  'createPost',
  'createAIReport',
  'createMediaAsset'
];

for (const method of mockMethods) {
  (storage as any)[method] = async (...args: any[]) => {
    await delay(50);
    if (method === 'createOrganization') return { id: 1, name: 'EcoStyle Brands' };
    if (method === 'getAllUsers') return [{ id: 1 }];
    return {};
  };
}

async function run() {
  const start = performance.now();
  await seedDummyData();
  const end = performance.now();
  console.log(`Seeding took ${end - start} ms`);
  process.exit(0);
}
run();
