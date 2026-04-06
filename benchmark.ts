import { seedDummyData } from "./server/seedData";
import { storage } from "./server/storage";
import { db } from "./server/db";

// Mocking the storage methods to simulate network latency
const MOCK_DELAY = 10; // 10ms per db call

const methodsToMock = [
  'createOrganization', 'getAllUsers', 'createUserOrganization',
  'createCreator', 'createAnalyticsMetric', 'createPost',
  'createAIReport', 'createMediaAsset'
];

methodsToMock.forEach(method => {
  const originalMethod = (storage as any)[method];
  (storage as any)[method] = async (...args: any[]) => {
    await new Promise(resolve => setTimeout(resolve, MOCK_DELAY));

    // Return fake objects to let seeding continue
    if (method === 'createOrganization') return { id: 'org_1', name: 'EcoStyle Brands' };
    if (method === 'getAllUsers') return [{ id: 'user_1' }];
    return { id: `mock_id_${Math.random()}` };
  };
});

async function runBenchmark() {
  const start = performance.now();
  try {
    await seedDummyData();
    const end = performance.now();
    console.log(`Seeding took ${end - start} milliseconds`);
  } catch (error) {
    console.error(error);
  } finally {
    process.exit(0);
  }
}

runBenchmark();
