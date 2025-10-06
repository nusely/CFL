export default function TestPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">CFL Hymnal Admin Panel</h1>
        <p className="text-gray-600 mb-8">Test page is working!</p>
        <div className="bg-white p-8 rounded-lg shadow-lg">
          <h2 className="text-2xl font-semibold text-gray-800 mb-4">System Status</h2>
          <div className="space-y-2">
            <p className="text-green-600">✅ Next.js is running</p>
            <p className="text-green-600">✅ Tailwind CSS is working</p>
            <p className="text-green-600">✅ Page routing is functional</p>
          </div>
        </div>
      </div>
    </div>
  );
}
