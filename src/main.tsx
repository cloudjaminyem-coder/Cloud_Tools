import '@fontsource-variable/instrument-sans';
import '@fontsource-variable/sofia-sans-condensed';
import './interface/style.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { FournisseurMagasin } from './etat/Magasin';
import { App } from './interface/App';

const racine = document.getElementById('racine');
if (racine) createRoot(racine).render(<StrictMode><FournisseurMagasin><App /></FournisseurMagasin></StrictMode>);
