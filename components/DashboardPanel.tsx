import React, { useEffect, useState, useMemo } from 'react';
import { db } from '../services/db';
import { SavedPatient } from '../types';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, 
  LineChart, Line, PieChart, Pie, Cell, Legend, CartesianGrid 
} from 'recharts';
import { Activity, Users, TrendingUp, Calendar, AlertCircle } from 'lucide-react';

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'];

export const DashboardPanel: React.FC = () => {
  const [patients, setPatients] = useState<SavedPatient[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      const data = await db.patients.getAll();
      setPatients(data);
      setIsLoading(false);
    };
    loadData();
  }, []);

  const stats = useMemo(() => {
    const total = patients.length;
    
    // Syndrome frequencies
    const syndromeCounts: Record<string, number> = {};
    patients.forEach(p => {
      const pattern = p.diagnosis?.patternId || 'Unknown';
      syndromeCounts[pattern] = (syndromeCounts[pattern] || 0) + 1;
    });
    
    const syndromeData = Object.entries(syndromeCounts)
      .map(([name, count]) => ({ name: name.length > 25 ? name.substring(0, 25) + '...' : name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8); // Top 8

    // Patient visits over time (by month/year)
    const visitsByMonth: Record<string, number> = {};
    patients.forEach(p => {
      const date = new Date(p.timestamp);
      const monthYear = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      visitsByMonth[monthYear] = (visitsByMonth[monthYear] || 0) + 1;
    });

    const timelineData = Object.entries(visitsByMonth)
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return { total, syndromeData, timelineData };
  }, [patients]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full text-slate-400">
        <Activity className="w-8 h-8 animate-spin text-emerald-500 mr-3" />
        <span className="font-bold tracking-widest uppercase">Loading Analytics...</span>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto h-full overflow-y-auto scrollbar-hide">
      <div className="flex items-center gap-3 mb-8">
        <TrendingUp className="w-8 h-8 text-emerald-400" />
        <h1 className="text-3xl font-black text-slate-100 tracking-tighter">Analytics Dashboard</h1>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 flex items-center gap-6 shadow-xl">
          <div className="w-16 h-16 rounded-2xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
            <Users className="w-8 h-8" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Total Patients</p>
            <p className="text-4xl font-black text-white">{stats.total}</p>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 flex items-center gap-6 shadow-xl">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
            <Activity className="w-8 h-8" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Syndromes Identified</p>
            <p className="text-4xl font-black text-white">{stats.syndromeData.length}</p>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 flex items-center gap-6 shadow-xl">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
            <Calendar className="w-8 h-8" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Active Months</p>
            <p className="text-4xl font-black text-white">{stats.timelineData.length}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Trend Line Chart */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl">
          <h2 className="text-lg font-bold text-slate-200 mb-6 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-indigo-400" /> Patient Visits Trend
          </h2>
          {stats.timelineData.length > 0 ? (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={stats.timelineData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="date" stroke="#64748b" tick={{ fill: '#64748b', fontSize: 12 }} />
                  <YAxis stroke="#64748b" tick={{ fill: '#64748b', fontSize: 12 }} allowDecimals={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px', color: '#f8fafc' }}
                    itemStyle={{ color: '#10b981', fontWeight: 'bold' }}
                  />
                  <Line type="monotone" dataKey="count" stroke="#10b981" strokeWidth={4} dot={{ r: 4, fill: '#10b981', strokeWidth: 0 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-72 flex flex-col items-center justify-center text-slate-500">
              <AlertCircle className="w-12 h-12 mb-3 opacity-20" />
              <p>No timeline data available</p>
            </div>
          )}
        </div>

        {/* Syndrome Bar Chart */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl">
          <h2 className="text-lg font-bold text-slate-200 mb-6 flex items-center gap-2">
            <Activity className="w-5 h-5 text-emerald-400" /> Top Syndromes
          </h2>
          {stats.syndromeData.length > 0 ? (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.syndromeData} layout="vertical" margin={{ top: 0, right: 30, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
                  <XAxis type="number" stroke="#64748b" tick={{ fill: '#64748b', fontSize: 12 }} allowDecimals={false} />
                  <YAxis dataKey="name" type="category" stroke="#64748b" tick={{ fill: '#64748b', fontSize: 11 }} width={120} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px', color: '#f8fafc' }}
                    cursor={{ fill: '#1e293b' }}
                  />
                  <Bar dataKey="count" fill="#3b82f6" radius={[0, 4, 4, 0]}>
                    {stats.syndromeData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-72 flex flex-col items-center justify-center text-slate-500">
              <AlertCircle className="w-12 h-12 mb-3 opacity-20" />
              <p>No syndrome data available</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardPanel;
