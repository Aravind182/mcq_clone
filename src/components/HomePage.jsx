import { useNavigate } from 'react-router-dom';

export default function HomePage() {
  const navigate = useNavigate();

  const startQuiz = () => {
    const el = document.documentElement;
    if (el.requestFullscreen) el.requestFullscreen();
    navigate('/quiz');
  };

  return (
    <div className="h-screen flex flex-col justify-center items-center bg-gray-100">
      <h1 className="text-4xl font-bold mb-6 text-gray-800">Welcome to the MCQ Test</h1>
      <button
        onClick={startQuiz}
        className="bg-blue-600 text-white px-6 py-3 rounded hover:bg-blue-700 shadow"
      >
        Attend Test
      </button>
    </div>
  );
}
