const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
// รับไฟล์ Static (index.html) จากโฟลเดอร์ปัจจุบัน
app.use(express.static(__dirname));

// ฐานข้อมูลจำลอง (Mock Database State)
let energyState = {
    currentWatt: 1450,
    todayKwh: 14.8,
    monthlyBudgetThb: 3000,
    powerLimitWatt: 3500,
    electricityRateThb: 4.42, // อัตราค่าไฟเฉลี่ยต่อหน่วย (บาท/kWh)
    devices: [
        { id: 1, name: 'เครื่องปรับอากาศ Master Bedroom', location: 'ห้องนอนใหญ่', power: 1200, status: true, icon: 'wind' },
        { id: 2, name: 'ตู้เย็น Smart Inverter', location: 'ห้องครัว', power: 150, status: true, icon: 'refrigerator' },
        { id: 3, name: 'เครื่องซักผ้า / อบผ้า', location: 'โซนซักล้าง', power: 0, status: false, icon: 'washing-machine' },
        { id: 4, name: 'ระบบไฟส่องสว่าง LED', location: 'รอบบ้าน', power: 100, status: true, icon: 'lightbulb' },
        { id: 5, name: 'เครื่องชาร์จรถยนต์ไฟฟ้า (EV Charger)', location: 'โรงจอดรถ', power: 0, status: false, icon: 'zap' }
    ]
};

// ประวัติการใช้ไฟจำลองย้อนหลัง 24 ชม.
const getHourlyHistory = () => {
    return {
        hours: ['00:00', '03:00', '06:00', '09:00', '12:00', '15:00', '18:00', '21:00'],
        usage: [0.8, 0.5, 0.6, 1.8, 2.4, 2.1, 3.5, 2.8]
    };
};

// API: ดึงข้อมูลแดชบอร์ด
app.get('/api/dashboard', (req, res) => {
    // คำนวณ Watt รวมจากอุปกรณ์ที่เปิดอยู่ + สุ่มค่าความผันผวนเล็กน้อยให้เหมือนจริง
    let activePower = energyState.devices
        .filter(d => d.status)
        .reduce((acc, d) => acc + d.power, 0);

    if (activePower > 0) {
        activePower += Math.floor(Math.random() * 40) - 20; // Fluctuation ±20W
    }

    energyState.currentWatt = Math.max(0, activePower);
    
    // ประมาณการค่าไฟต่อเดือน (บาท) = (kWh ต่อวัน * 30 วัน) * อัตราค่าไฟ
    const estMonthlyCost = (energyState.todayKwh * 30 * energyState.electricityRateThb).toFixed(2);

    res.json({
        ...energyState,
        estMonthlyCost,
        history: getHourlyHistory()
    });
});

// API: เปิด/ปิด อุปกรณ์ไฟฟ้า
app.post('/api/devices/toggle', (req, res) => {
    const { id, status } = req.body;
    const device = energyState.devices.find(d => d.id === id);
    if (device) {
        device.status = status;
        // ปรับค่าไฟของ EV Charger หรือเครื่องซักผ้าเมื่อสวิตช์เปิด
        if (id === 5) device.power = status ? 3500 : 0;
        if (id === 3) device.power = status ? 8000 : 0;

        return res.json({ success: true, device });
    }
    res.status(404).json({ success: false, message: 'ไม่พบอุปกรณ์' });
});

// API: ตั้งค่าขีดจำกัดการใช้ไฟ (Overload Threshold)
app.post('/api/settings/limit', (req, res) => {
    const { powerLimitWatt } = req.body;
    if (powerLimitWatt) {
        energyState.powerLimitWatt = Number(powerLimitWatt);
        return res.json({ success: true, powerLimitWatt: energyState.powerLimitWatt });
    }
    res.status(400).json({ success: false, message: 'ข้อมูลไม่ถูกต้อง' });
});

app.listen(PORT, () => {
    console.log(`================================================`);
    console.log(`🚀 Smart Energy App Server is running!`);
    console.log(`📍 URL: http://localhost:${PORT}`);
    console.log(`================================================`);
});