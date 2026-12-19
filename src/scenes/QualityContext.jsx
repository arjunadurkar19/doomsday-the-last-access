import { createContext, useContext } from 'react';
import { TIERS } from '../lib/quality';

export const QualityContext = createContext(TIERS.high);
export const useQuality = () => useContext(QualityContext);