import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { handoversApi } from '../services/api';
import { HandoverSummary } from '../services/api';

export default function HandoverList() {
  const [handovers, setHandovers] = useState<HandoverSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState({ patientId: '', date: '' });

  async function load() {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (filter.patientId) params['patientId'] = filter.patientId;
      if (filter.date) params['date'] = filter.date;
      const data = await handoversApi.search(params);
      setHandovers(data);
      setError(null);
    } catch (e: any) {
      setError(e.message || 'Failed to load handovers');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function handleFilterChange(e: React.ChangeEvent<HTMLInputElement>) {
    setFilter({ ...filter, [e.target.name]: e.target.value });
  }

  return (
    <div className="container mx-auto max-w-5xl py-8 px-4">
      <h1 className="mb-6 text-2xl font-bold text-primary">Saved Handovers</h1>

      {/* Search */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <input
            type="text"
            name="patientId"
            placeholder="Filter by Patient ID / MRN"
            value={filter.patientId}
            onChange={handleFilterChange}
            className="w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary text-sm"
          />
        </div>
        <div className="sm:w-44">
          <input
            type="date"
            name="date"
            value={filter.date}
            onChange={handleFilterChange}
            className="w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary text-sm"
          />
        </div>
        <div className="flex flex-row gap-3">
          <button
            onClick={load}
            className="rounded-md bg-primary px-4 py-2 text-sm text-white hover:bg-primary-hover"
          >
            Search
          </button>
          <Link
            to="/new"
            className="rounded-md bg-secondary px-4 py-2 text-sm text-white hover:bg-teal-700"
          >
            + New Report
          </Link>
        </div>
      </div>

      {/* List */}
      {loading ? (
        <p className="text-gray-500">Loading…</p>
      ) : error ? (
        <p className="text-red-600">{error}</p>
      ) : handovers.length === 0 ? (
        <p className="py-8 text-center text-gray-500">No handovers found. Create a new report.</p>
      ) : (
        <div className="space-y-3">
          {handovers.map(h => (
            <Link
              key={h.id}
              to={`/handover/${h.id}`}
              className="block rounded-lg border border-gray-200 bg-white p-4 shadow-sm transition-colors hover:border-primary hover:bg-gray-50"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-gray-800">{h.title}</h3>
                  <p className="text-sm text-gray-600">Patient: {h.patientName}</p>
                </div>
                <div className="shrink-0 text-right text-xs text-gray-500">
                  <span className={`inline-block rounded px-2 py-1 font-medium ${
                    h.status === 'final' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {h.status}
                  </span>
                  <p className="mt-1">{new Date(h.date).toLocaleDateString()}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
