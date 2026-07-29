import React, { useState, useEffect } from 'react';
import { X, KeyRound, Save, Plus, Trash2, CheckCircle2 } from 'lucide-react';
import { getStoredApiKeys, saveApiKeys } from '../services/apiKeyManager';
import { Language } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
}

export default function SettingsModal({ isOpen, onClose, language }: SettingsModalProps) {
  const [keys, setKeys] = useState<string[]>(['']);
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const stored = getStoredApiKeys();
      setKeys(stored.length > 0 ? stored : ['']);
      setIsSaved(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleKeyChange = (index: number, value: string) => {
    const newKeys = [...keys];
    newKeys[index] = value;
    setKeys(newKeys);
    setIsSaved(false);
  };

  const handleAddKey = () => {
    if (keys.length < 5) {
      setKeys([...keys, '']);
      setIsSaved(false);
    }
  };

  const handleRemoveKey = (index: number) => {
    const newKeys = keys.filter((_, i) => i !== index);
    if (newKeys.length === 0) newKeys.push('');
    setKeys(newKeys);
    setIsSaved(false);
  };

  const handleSave = () => {
    const validKeys = keys.map(k => k.trim()).filter(k => k.length > 0);
    saveApiKeys(validKeys);
    
    // update state to valid keys only
    setKeys(validKeys.length > 0 ? validKeys : ['']);
    setIsSaved(true);
    
    setTimeout(() => {
      setIsSaved(false);
    }, 3000);
  };

  const t = {
    title: language === Language.ENGLISH ? 'Settings' : 'Pengaturan',
    apiKeys: language === Language.ENGLISH ? 'Gemini API Keys (Max 5)' : 'Gemini API Keys (Maks 5)',
    apiKeysDesc: language === Language.ENGLISH ? 'Enter up to 5 API keys. The system will use them when analyzing data.' : 'Masukkan hingga 5 API key. Sistem akan menggunakannya untuk menganalisis data.',
    save: language === Language.ENGLISH ? 'Save Keys' : 'Simpan Keys',
    addKey: language === Language.ENGLISH ? 'Add Key' : 'Tambah Key',
    saved: language === Language.ENGLISH ? 'Saved!' : 'Tersimpan!'
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg shadow-2xl flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center">
              <KeyRound className="w-5 h-5 text-emerald-400" />
            </div>
            <h2 className="text-xl font-bold text-slate-100">{t.title}</h2>
          </div>
          <button 
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6">
          <div>
            <h3 className="text-sm font-bold text-slate-200 mb-1">{t.apiKeys}</h3>
            <p className="text-xs text-slate-400 mb-4">{t.apiKeysDesc}</p>
            
            <div className="space-y-3">
              {keys.map((key, index) => (
                <div key={index} className="flex items-center gap-2">
                  <div className="flex-1 relative">
                    <KeyRound className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input 
                      type="password"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 pl-10 pr-4 text-sm focus:border-emerald-500 outline-none font-mono text-slate-300"
                      placeholder={`API Key ${index + 1}`}
                      value={key}
                      onChange={(e) => handleKeyChange(index, e.target.value)}
                    />
                  </div>
                  <button
                    onClick={() => handleRemoveKey(index)}
                    className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-slate-500 hover:text-rose-400 hover:border-rose-900 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            {keys.length < 5 && (
              <button 
                onClick={handleAddKey}
                className="mt-4 flex items-center gap-2 text-sm font-bold text-emerald-500 hover:text-emerald-400 transition-colors"
              >
                <Plus className="w-4 h-4" /> {t.addKey}
              </button>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-slate-800 bg-slate-900/50 shrink-0 flex justify-end gap-3 rounded-b-3xl">
          <button 
            onClick={onClose}
            className="px-6 py-3 rounded-xl font-bold text-sm text-slate-400 hover:text-slate-200 transition-colors"
          >
            Cancel
          </button>
          <button 
            onClick={handleSave}
            className="px-6 py-3 rounded-xl font-bold text-sm bg-emerald-600 hover:bg-emerald-500 text-white transition-colors flex items-center gap-2"
          >
            {isSaved ? <CheckCircle2 className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            {isSaved ? t.saved : t.save}
          </button>
        </div>
      </div>
    </div>
  );
}
