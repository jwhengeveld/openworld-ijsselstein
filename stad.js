// IJsselstein: wat de kaart niet weet. De oude torens, de molen, de stadspoorten, de zendmast en wat IJsselsteiners zoal zeggen.
import './stadtekst.js';
import { haak } from '../../engine/kern/haken.js';
import { bouwOud, draaiMolen } from './oud.js';
import { bouwZender, stapZender } from './zender.js';
import './praatjes.js';
import './fun.js';
haak('bouwLaat', sc => {
  bouwOud(sc);
  bouwZender(sc);
});
haak('omgeving', dt => {
  draaiMolen(dt);
  stapZender();
});
