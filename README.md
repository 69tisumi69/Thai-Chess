# Thai-Chess

เล่นเลย: https://69tisumi69.github.io/Thai-Chess/

เกมหมากรุกไทยเล่นกับบอท 7 ระดับ เล่นได้บนคอม แท็บเล็ต และมือถือ ไม่ต้องมีเซิร์ฟเวอร์ เปิดจากเว็บครั้งแรกแล้วเล่นต่อแบบไม่ต่อเน็ตได้

## ความสามารถ

- บอท 7 ระดับ หัดเดินถึงท้าทายใช้เอนจินที่เขียนเอง ยากและเซียนใช้ Fairy-Stockfish ผ่าน WebAssembly (ถ้าโหลดไม่ได้จะใช้เอนจินที่เขียนเองแทน)
- คำใบ้ ย้อนตา เลือกฝ่าย กลับด้านกระดาน แบบตัวหมาก 3 แบบ
- จับเวลาได้ (เลือกในตั้งค่า ค่าเริ่มต้นคือไม่จับ)
- ฝึกไล่จน 5 แบบ โจทย์คัดจากตำแหน่งที่เอนจินไล่จนทันศักดิ์จริง
- สำรองและกู้คืนสถิติ
- นับศักดิ์กระดานและศักดิ์หมากอัตโนมัติ
- สถิติผู้เล่น วิเคราะห์จุดพลาดหลังจบเกม และดูเกมเก่า
- บอทระดับยากขึ้นไปจำแนวที่เคยแพ้ในเครื่องนั้น แล้วพยายามเลี่ยง

## โครงสร้าง

| ที่อยู่ | คืออะไร |
| --- | --- |
| `index.html`, `fairy-engine.js`, `sw.js` | ไฟล์ที่ build แล้ว ห้ามแก้ตรง ๆ |
| `fairy/` | Fairy-Stockfish ฉบับเบราว์เซอร์ พร้อมแพตช์และวิธีสร้างใหม่ |
| `src/sw.js` | เก็บเกมไว้ในเครื่องให้เล่นแบบไม่ต่อเน็ต |
| `fonts/` | ฟอนต์ Sarabun และ Srisakdi (สัญญาอนุญาต OFL) |
| `icons/`, `manifest.json` | ไอคอนเกม (สร้างด้วย `tools/icon.py`) |
| `src/page.html` | หน้าเกมและ UI |
| `src/engine.js` | กติกาและเอนจิน (alpha-beta, transposition table) |
| `src/weights.json` | น้ำหนักประเมินตำแหน่ง |
| `src/endgames.json` | โจทย์ฝึกไล่จน (สร้างด้วย `tools/endgames.js`) |
| `test/` | ทดสอบตาเดินและหน้าเว็บ |
| `tools/` | ปรับน้ำหนัก แข่งกับเอนจินอื่น คำนวณตารางปลายกระดาน |

## พัฒนาต่อ

```sh
node build.js          # สร้าง index.html, fairy-engine.js และ sw.js
node test/perft.js     # ตรวจกติกาการเดิน
node test/fairy.js     # ตรวจ Fairy-Stockfish
python3 test/features.py # จับเวลา ฝึกไล่จน วิเคราะห์ สำรองข้อมูล
python3 test/offline.py # ตัดเน็ตแล้วเล่น
python3 test/e2e.py    # เล่นจริงผ่านเบราว์เซอร์ (ต้องมี playwright)
```

สคริปต์ `gen.js` และ `match.js` ใน `tools/` ต้องมี [Fairy-Stockfish](https://github.com/fairy-stockfish/Fairy-Stockfish) ระบุที่อยู่ผ่านตัวแปร `FAIRY`

```sh
cd tools
FAIRY=/path/to/stockfish node gen.js 1 480     # สร้างข้อมูล 480 วินาที (รันซ้ำด้วยเลข 2)
node tune.js 60                                # ปรับน้ำหนักจาก data1.txt และ data2.txt
FAIRY=/path/to/stockfish node match.js 1 300 2000 "fs:nodes 100000"
```

## บันทึกเกม

ปุ่มคัดลอกในแท็บสถิติให้ข้อความ `MR1|ชื่อ|lv|me|res|aid หรือ solo|ตาเดิน` (ต่อท้าย `-fs` ถ้าเล่นกับ Fairy-Stockfish) ตาเดินใช้ 2 อักษรต่อตา (ช่องต้นทางและปลายทาง) เรียง `A-Za-z0-9-_` ตามช่อง 0 ถึง 63 โดย 0 คือ ก๑ และ 63 คือ ญ๘ ส่วน `lv` คือ 0 หัดเดิน 1 ง่าย 2 กลาง 5 เริ่มเก่ง 6 ท้าทาย 3 ยาก 4 เซียน

การส่งบันทึกเกมอัตโนมัติทำงานเฉพาะเมื่อเปิดเกมใน Claude และผู้เล่นอนุญาต บนเว็บอื่นสถิติจะเก็บในเครื่องผู้เล่นเท่านั้น

## สัญญาอนุญาต

โค้ดใน repo นี้ใช้ [GNU GPLv3](LICENSE) เอนจินระดับสูงมาจาก [Fairy-Stockfish](https://github.com/fairy-stockfish/Fairy-Stockfish) โดยทีม Fairy-Stockfish และ Stockfish ซึ่งใช้ GPLv3 เช่นกัน รายละเอียดการแก้ไขอยู่ใน [`fairy/`](fairy/README.md)
