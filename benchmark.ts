import { seedDummyData } from "./server/seedData.ts";
import { storage } from "./server/storage.ts";

async function measure() {
  const mockDelay = () => new Promise(resolve => setTimeout(resolve, 50));

  // Mock storage methods to simulate DB delay
  storage.createOrganization = async (org) => { await mockDelay(); return { id: 'org-1', ...org } as any; };
  storage.getAllUsers = async () => { await mockDelay(); return [{ id: 'user-1' }] as any; };
  storage.createUserOrganization = async () => { await mockDelay(); return {} as any; };
  storage.createCreator = async () => { await mockDelay(); return {} as any; };
  storage.createAnalyticsMetric = async () => { await mockDelay(); return {} as any; };
  storage.createPost = async () => { await mockDelay(); return {} as any; };
  storage.createAIReport = async () => { await mockDelay(); return {} as any; };
  storage.createMediaAsset = async () => { await mockDelay(); return {} as any; };

  const start = performance.now();
  await seedDummyData();
  const end = performance.now();
  console.log(`Seeding took ${end - start} ms`);
}

measure().catch(console.error);