import { Router } from 'express';
import paytrCallbackRota from './Paytr/PaytrCallbackRota';
import paytrOdemeRotalari from './Paytr/PaytrOdemeRotalari';
import { paytrOtomatikIadeIzleyiciBaslat } from './Paytr/PaytrOtomatikIadeIzleyici';
import paytrYonetimRotalari from './Paytr/PaytrYonetimRotalari';

const router = Router();

router.use(paytrOdemeRotalari);
router.use(paytrCallbackRota);
router.use(paytrYonetimRotalari);

paytrOtomatikIadeIzleyiciBaslat();

export default router;
