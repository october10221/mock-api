import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8 bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <main className="flex flex-col items-center gap-8 text-center max-w-4xl">
        <h1 className="text-6xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
          Mock API Server
        </h1>

        <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl">
          สร้าง Mock API สำหรับการพัฒนา Frontend โดยไม่ต้องรอ Backend เสร็จก่อน
          จัดการ endpoints, responses และ test ได้ง่ายผ่าน UI
        </p>

        <div className="flex gap-4 items-center flex-wrap justify-center">
          <Link href="/dashboard">
            <Button size="lg" className="text-lg px-8 py-6">
              เริ่มต้นใช้งาน
            </Button>
          </Link>

          <Link href="/dashboard/logs">
            <Button variant="outline" size="lg" className="text-lg px-8 py-6">
              ดู Request Logs
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12 w-full">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg">
            <div className="text-4xl mb-4">🚀</div>
            <h3 className="font-bold text-xl mb-2">เริ่มต้นง่าย</h3>
            <p className="text-gray-600 dark:text-gray-400">
              สร้าง Project, Resource และ Endpoint ได้ในไม่กี่คลิก
            </p>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg">
            <div className="text-4xl mb-4">⚡</div>
            <h3 className="font-bold text-xl mb-2">Response ยืดหยุ่น</h3>
            <p className="text-gray-600 dark:text-gray-400">
              กำหนด Status Code, Headers, Body และ Delay ได้ตามต้องการ
            </p>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg">
            <div className="text-4xl mb-4">💾</div>
            <h3 className="font-bold text-xl mb-2">บันทึกอัตโนมัติ</h3>
            <p className="text-gray-600 dark:text-gray-400">
              ข้อมูลถูกเก็บใน SQLite ไม่หายแม้ stop/start server
            </p>
          </div>
        </div>

        <div className="mt-12 p-6 bg-white dark:bg-gray-800 rounded-lg shadow-lg w-full">
          <h3 className="font-bold text-xl mb-4">📱 เรียกใช้จาก Mobile App</h3>
          <div className="bg-gray-100 dark:bg-gray-900 p-4 rounded font-mono text-sm text-left overflow-x-auto">
            <code>
              http://localhost:3000/api/mock/&#123;your-path&#125;
              <br />
              <span className="text-gray-500">// ตัวอย่าง:</span>
              <br />
              http://192.168.1.100:3000/api/mock/api/v1/users
            </code>
          </div>
        </div>
      </main>
    </div>
  );
}


