import { useState } from 'react';
import axios from 'axios';

export const useTranslation = () => {
  const [translated, setTranslated] = useState('');
  const [translating, setTranslating] = useState(false);

  const translate = async (text: string, targetLang: string) => {
    setTranslating(true);
    try {
      const res = await axios.post('/api/nexus/translate', { text, targetLang });
      setTranslated(res.data.translatedText);
    } finally {
      setTranslating(false);
    }
  };

  return { translated, translating, translate };
};
