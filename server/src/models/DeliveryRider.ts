import mongoose from 'mongoose';
export interface IDeliveryRider {
  _id?: string;
  name: string;
  phone: string;
  vehicle: 'Bike' | 'Scooter' | 'Cycle';
  vehicleNumber: string;
  rating: number;
  photo: string;
  isAvailable: boolean;
  currentLocation: {
    type: 'Point';
    coordinates: [number, number];
  };
  createdAt: Date;
  updatedAt: Date;
}

const deliveryRiderSchema = new mongoose.Schema<IDeliveryRider>(
  {
    name: { type: String, required: true },
    phone: { type: String, required: true },
    vehicle: {
      type: String,
      enum: ['Bike', 'Scooter', 'Cycle'],
      required: true,
    },
    vehicleNumber: { type: String, required: true },
    rating: { type: Number, default: 4.5, min: 1, max: 5 },
    photo: { type: String, required: true },
    isAvailable: { type: Boolean, default: true },
    currentLocation: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
        required: true,
      },
      coordinates: {
        type: [Number],
        required: true,
        validate: {
          validator: (value: number[]) => value.length === 2,
          message: 'Coordinates must contain [longitude, latitude]',
        },
      },
    },
  },
  { timestamps: true }
);

deliveryRiderSchema.index({ currentLocation: '2dsphere' });

export const DeliveryRider = mongoose.model<IDeliveryRider>(
  'DeliveryRider',
  deliveryRiderSchema
);
