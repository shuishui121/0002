import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import DefensePlanner from '@/pages/DefensePlanner';
import SchemeCompare from '@/pages/SchemeCompare';

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<DefensePlanner />} />
        <Route path="/compare" element={<SchemeCompare />} />
      </Routes>
    </Router>
  );
}
