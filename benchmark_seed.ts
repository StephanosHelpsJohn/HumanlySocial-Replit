import { seedDummyData } from "./server/seedData.ts";
import { storage } from "./server/storage.ts";

// Mock the storage to simulate DB latency
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const mockMethods = [
  'createOrganization', 'createUserOrganization', 'getAllUsers',
  'createCreator', 'createAnalyticsMetric', 'createPost',
  'createAIReport', 'createMediaAsset'
];

for (const method of mockMethods) {
  storage[method] = async (data) => {
    await delay(10); // 10ms simulated latency
    return { id: 1, ...data, name: data?.name || 'Mocked' };
  };
}

// Override getAllUsers separately
storage.getAllUsers = async () => {
  await delay(10);
  return [{ id: 1, username: 'testuser' }];
};

async function runBenchmark() {
  console.time("seedDummyData");
  await seedDummyData();
  console.timeEnd("seedDummyData");
  process.exit(0);
}

runBenchmark();
