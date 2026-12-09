import './env.js';
import { env } from './env.js';
import app from './app.js';
import { connectDatabase } from './config/database.js';

import { DeliveryRider } from './models/DeliveryRider.js';

const PORT = parseInt(env.PORT, 10);

const seedRidersIfEmpty = async () => {
  const count = await DeliveryRider.countDocuments();
  if (count > 0) return;
  
  await DeliveryRider.insertMany([
    {
      name: 'Rahul Kumar',
      phone: '9876543210',
      vehicle: 'Bike',
      vehicleNumber: 'RJ14-AB-1234',
      rating: 4.8,
      photo: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Rahul',
      isAvailable: true,
      currentLocation: { type: 'Point', coordinates: [75.7873, 26.9124] }
    },
    {
      name: 'Amit Singh',
      phone: '9988776655',
      vehicle: 'Scooter',
      vehicleNumber: 'RJ14-CD-5678',
      rating: 4.6,
      photo: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Amit',
      isAvailable: true,
      currentLocation: { type: 'Point', coordinates: [75.8200, 26.9300] }
    },
    {
      name: 'Vijay Sharma',
      phone: '9112233445',
      vehicle: 'Bike',
      vehicleNumber: 'RJ14-EF-9012',
      rating: 4.9,
      photo: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Vijay',
      isAvailable: true,
      currentLocation: { type: 'Point', coordinates: [75.7500, 26.8900] }
    },
    {
      name: 'Deepak Verma',
      phone: '9765432109',
      vehicle: 'Scooter',
      vehicleNumber: 'RJ14-GH-3456',
      rating: 4.7,
      photo: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Deepak',
      isAvailable: true,
      currentLocation: { type: 'Point', coordinates: [75.8100, 26.9500] }
    },
    {
      name: 'Suresh Patel',
      phone: '9654321098',
      vehicle: 'Cycle',
      vehicleNumber: 'N/A',
      rating: 4.5,
      photo: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Suresh',
      isAvailable: true,
      currentLocation: { type: 'Point', coordinates: [75.7700, 26.9200] }
    }
  ]);
  console.log('✅ 5 fake delivery riders seeded!');
};

connectDatabase().then(async () => {
  await seedRidersIfEmpty();
  app.listen(PORT, () => {
    console.log(`✅ GreenCart server running at http://localhost:${PORT}`);
    console.log(`   Environment: ${env.NODE_ENV}`);
  });
}).catch((err) => {
  console.error('❌ Failed to start server:', err);
  process.exit(1);
});
