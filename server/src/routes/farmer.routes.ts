import express, { Request, Response } from 'express';
import { WithdrawalRequest } from '../models/WithdrawalRequest.js';
import { User } from '../models/User.js';
import { Order } from '../models/Order.js';
import { authenticateToken } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/role.middleware.js';

const router = express.Router();

// POST /api/farmers/withdraw
router.post('/withdraw', authenticateToken, requireRole(['farmer']), async (req: Request, res: Response) => {
  try {
    const { amount } = req.body;
    const farmerId = (req as any).userId;
    
    if (!amount || amount <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid amount' });
    }

    const farmer = await User.findById(farmerId);
    if (!farmer) {
      return res.status(404).json({ success: false, message: 'Farmer not found' });
    }

    await WithdrawalRequest.create({
      farmer: farmerId,
      farmerName: farmer.name,
      amount,
      upiId: farmer.paymentDetails?.upiId,
      accountNumber: farmer.paymentDetails?.accountNumber,
      ifscCode: farmer.paymentDetails?.ifscCode,
      status: 'pending'
    });

    res.json({ success: true, message: 'Withdrawal request submitted!' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error while submitting withdrawal' });
  }
});

// GET /api/farmers/earnings
router.get('/earnings', authenticateToken, requireRole(['farmer']), async (req: Request, res: Response) => {
  try {
    const farmerId = (req as any).userId;
    
    // Only count delivered or in_transit orders
    const orders = await Order.find({ 
      farmer: farmerId,
      status: { $in: ['delivered', 'in_transit', 'shipped'] } 
    });

    // Sum earnings: farmerAmount if it exists, otherwise fallback to 98.5%
    const totalEarned = orders.reduce((sum, o) => 
      sum + (o.farmerAmount || (o.totalAmount || 0) * 0.985), 0
    );

    // Only count paid withdrawals
    const withdrawals = await WithdrawalRequest.find({
      farmer: farmerId,
      status: 'paid'
    }).sort({ createdAt: -1 });

    const totalWithdrawn = withdrawals.reduce((sum, w) => sum + w.amount, 0);

    // Fetch all for history (pending, rejected, paid)
    const withdrawalHistory = await WithdrawalRequest.find({ farmer: farmerId }).sort({ createdAt: -1 }).limit(10);

    res.json({
      success: true,
      data: {
        totalEarned: totalEarned.toFixed(2),
        totalWithdrawn: totalWithdrawn.toFixed(2),
        available: (totalEarned - totalWithdrawn).toFixed(2),
        recentWithdrawals: withdrawalHistory
      }
    });
  } catch (error) {
    console.error('Earnings error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching earnings' });
  }
});

export default router;
