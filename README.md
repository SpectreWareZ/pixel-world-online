# Pixel World Online

เกม RPG พิกเซลภาษาไทยสำหรับผู้เล่นคนเดียว สำรวจหมู่บ้าน รับภารกิจ เก็บทรัพยากร คราฟต์อุปกรณ์ และตามหามังกร

- เดินด้วย WASD หรือปุ่มลูกศร กระโดดด้วย Space
- คลิกหรือกด J เพื่อโจมตี กด E เพื่อโต้ตอบเมื่ออยู่ใกล้เป้าหมาย
- B กระเป๋า · Q ภารกิจ · C คราฟต์ · M แผนที่ · H ใช้ยา · P ตัวละคร · Esc ตั้งค่า
- มือถือใช้จอยและปุ่มสัมผัสบนหน้าจอ

เซฟอยู่ใน LocalStorage ของเบราว์เซอร์บนเว็บไซต์ที่เล่น การเปลี่ยนเว็บไซต์หรือเครื่องจะไม่ย้ายเซฟตามไปด้วย

## Bevy + Rust + WebAssembly

Bevy App และ Bevy ECS รันระบบเดิน การชนกับแผนที่ผ่าน callback การไล่ล่า การโจมตี และการเกิดใหม่ของศัตรูที่ 60 ขั้นต่อวินาที ดู src/lib.rs ส่วน JavaScript ดูแล Canvas 2D, HTML, การรับอินพุต, ข้อมูลแผนที่, เควสต์, เศรษฐกิจ, รางวัล และ LocalStorage ใช้เซฟ pwo.v1 เดิม

## สร้างและทดสอบ

ใช้ Rust พร้อม target wasm32-unknown-unknown และ Node.js

```sh
cargo build --locked --release --target wasm32-unknown-unknown
cp target/wasm32-unknown-unknown/release/pixel_world.wasm ./pixel_world.wasm
node --test tests/engine.mjs
```

เผยแพร่ผ่าน GitHub Pages จาก main ที่ / โดย commit ไฟล์ pixel_world.wasm ที่สร้างแล้วด้วย ฟอนต์และใบอนุญาตอยู่ใน vendor/ เปิดเว็บผ่าน HTTPS หรือ HTTP เนื่องจากเบราว์เซอร์ต้องโหลดโมดูล WebAssembly ผ่าน fetch
