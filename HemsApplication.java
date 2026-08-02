package com.ecopulse.hems;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@SpringBootApplication
@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class HemsApplication {

    private static final Map<String, Boolean> devices = new HashMap<>();

    static {
        devices.put("aircon", true);
        devices.put("ev", true);
        devices.put("waterHeater", false);
    }

    public static void main(String[] args) {
        SpringApplication.run(HemsApplication.class, args);
        System.out.println("==================================================");
        System.out.println("⚡ EcoPulse HEMS Ultimate Pro Java Backend Ready!");
        System.out.println("==================================================");
    }

    @GetMapping("/energy/live")
    public Map<String, Object> getLiveMetrics() {
        Map<String, Object> response = new HashMap<>();

        // คำนวณโหลดไฟตามอุปกรณ์ที่เปิดอยู่จริง
        double basePower = 0.6;
        if (devices.getOrDefault("aircon", false)) basePower += 1.8;
        if (devices.getOrDefault("ev", false)) basePower += 3.5;
        if (devices.getOrDefault("waterHeater", false)) basePower += 2.5;

        double livePower = basePower + (Math.random() - 0.5) * 0.2;
        double solarKw = 4.20 + (Math.random() - 0.5) * 0.3; // กำลังผลิตโซลาร์
        double gridKw = livePower - solarKw; // ถ้าติดลบแปลว่าขายไฟคืนให้การไฟฟ้า

        double voltage = 220.0 + (Math.random() - 0.5) * 2.0;
        double currentA = (livePower * 1000.0) / voltage;

        response.put("powerKw", Math.round(livePower * 100.0) / 100.0);
        response.put("solarKw", Math.round(solarKw * 100.0) / 100.0);
        response.put("gridKw", Math.round(gridKw * 100.0) / 100.0);
        response.put("batteryPercent", 85);
        response.put("voltage", Math.round(voltage * 10.0) / 10.0);
        response.put("currentA", Math.round(currentA * 10.0) / 10.0);
        response.put("devices", devices);

        return response;
    }

    @PostMapping("/device/toggle")
    public Map<String, Object> toggleDevice(@RequestBody Map<String, Object> payload) {
        String device = (String) payload.get("device");
        Boolean state = (Boolean) payload.get("state");
        if (device != null && state != null) {
            devices.put(device, state);
        }
        Map<String, Object> res = new HashMap<>();
        res.put("status", "success");
        return res;
    }

    @GetMapping("/energy/history")
    public List<Map<String, Object>> getHistoryLogs() {
        List<Map<String, Object>> logs = new ArrayList<>();
        String[] times = {"10:00 น.", "09:00 น.", "08:00 น.", "07:00 น.", "06:00 น."};
        double[] loads = {5.8, 5.2, 3.1, 1.5, 0.8};
        double[] solars = {4.2, 3.8, 2.0, 0.4, 0.0};

        for (int i = 0; i < times.length; i++) {
            Map<String, Object> item = new HashMap<>();
            item.put("time", "วันนี้ " + times[i]);
            item.put("loadKwh", loads[i]);
            item.put("solarKwh", solars[i]);
            item.put("gridKwh", Math.round((loads[i] - solars[i]) * 10.0) / 10.0);
            item.put("tou", i < 3 ? "On-Peak" : "Off-Peak");
            item.put("cost", Math.max(0, loads[i] - solars[i]) * 4.22);
            logs.add(item);
        }
        return logs;
    }

    @GetMapping("/energy/calculate")
    public Map<String, Object> calculateBill(@RequestParam(defaultValue = "420") double kwh) {
        double baseCost = (150 * 3.2484) + (250 * 4.2218) + ((kwh - 400) * 4.4217);
        double totalBill = (baseCost + 38.22 + (kwh * 0.3972)) * 1.07;
        Map<String, Object> result = new HashMap<>();
        result.put("totalBill", Math.round(totalBill * 100.0) / 100.0);
        return result;
    }
}