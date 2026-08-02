const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

let devices = { aircon: true, ev: true, waterHeater: false };

app.get('/api/energy/live', (req, res) => {
    let basePower = 0.6;
    if (devices.aircon) basePower += 1.8;
    if (devices.ev) basePower += 3.5;
    if (devices.waterHeater) basePower += 2.5;

    const livePower = basePower + (Math.random() - 0.5) * 0.2;
    const solarKw = 4.20 + (Math.random() - 0.5) * 0.3;
    const gridKw = livePower - solarKw;
    const voltage = 220.0 + (Math.random() - 0.5) * 2.0;

    res.json({
        powerKw: Number(livePower.toFixed(2)),
        solarKw: Number(solarKw.toFixed(2)),
        gridKw: Number(gridKw.toFixed(2)),
        batteryPercent: 85,
        voltage: Number(voltage.toFixed(1)),
        currentA: Number(((livePower * 1000) / voltage).toFixed(1)),
        devices: devices
    });
});

app.post('/api/device/toggle', (req, res) => {
    const { device, state } = req.body;
    if (device && typeof state === 'boolean') devices[device] = state;
    res.json({ status: 'success' });
});

app.get('/api/energy/history', (req, res) => {
    res.json([
        { time: 'วันนี้ 10:00 น.', loadKwh: 5.8, solarKwh: 4.2, gridKwh: 1.6, tou: 'On-Peak', cost: 6.75 },
        { time: 'วันนี้ 09:00 น.', loadKwh: 5.2, solarKwh: 3.8, gridKwh: 1.4, tou: 'On-Peak', cost: 5.90 },
        { time: 'วันนี้ 08:00 น.', loadKwh: 3.1, solarKwh: 2.0, gridKwh: 1.1, tou: 'On-Peak', cost: 4.64 }
    ]);
});

app.get('/api/energy/calculate', (req, res) => {
    const kwh = parseFloat(req.query.kwh) || 420;
    const baseCost = (150 * 3.2484) + (250 * 4.2218) + ((kwh - 400) * 4.4217);
    const totalBill = (baseCost + 38.22 + (kwh * 0.3972)) * 1.07;
    res.json({ totalBill: Number(totalBill.toFixed(2)) });
});

app.listen(PORT, () => {
    console.log(`⚡ Node Server Ultimate Pro Active on port ${PORT}`);
});