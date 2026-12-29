"""Run after rebuilding the local study, from lab/wetlands or the Taller root."""
import json
import unittest
from unittest.mock import patch

import numpy as np
from scipy import ndimage as nd

import study as s


class Wetlands(unittest.TestCase):
    def test_drainage_direction(self):
        with patch.object(s,'SHAPE',(10,10)):
            line = [(s.WEST+25,s.NORTH+35),(s.WEST+25,s.NORTH+65)]
            d = s.drainage([line])
            self.assertEqual(d[3,2],0)
            self.assertEqual(d[6,2],0)
            self.assertEqual(d[6,4],20)
            self.assertEqual(d[2,2],10)

    def test_region(self):
        game = np.fromfile(s.OUT/'game.bin','u1').reshape(s.SHAPE)
        codes = np.fromfile(s.OUT/'cover.bin','u1').reshape(s.SHAPE)
        self.assertTrue((codes<=6).all())
        np.testing.assert_array_equal(game==255,codes==5)
        base = (game!=255)&((game&127)>=s.BASE_THRESHOLD)
        np.testing.assert_array_equal(base,np.isin(codes,[1,2,6]))
        proposed = codes==3
        study = proposed|(codes==4)
        canopy = np.fromfile(s.AIR/'cover.bin','u1').reshape(s.SHAPE)&3
        valid = np.load(s.AIR/'aerial.npy')
        self.assertFalse((study&(~valid|(canopy!=0))).any())
        y,x = np.ogrid[:s.SHAPE[0],:s.SHAPE[1]]
        hold = ((s.WEST+5+x*s.STEP-8012)**2+(s.NORTH+5+y*s.STEP+2482)**2<=380**2)
        self.assertFalse((proposed&hold).any())
        self.assertTrue(((codes==4)&hold).any())
        groups,n = nd.label(proposed)
        self.assertGreater(n,0)
        self.assertGreaterEqual(np.bincount(groups.ravel())[1:].min(),4)
        summary = json.loads((s.OUT/'study.json').read_text())
        for key,mask in [('base',base),('water',codes==5),('check',codes==6),('added',proposed),
                         ('total',base|proposed),('review',codes==4)]:
            self.assertAlmostEqual(summary[key],mask.sum()/100)
        photos = {p['file'][13:-5]:p for p in summary['photos']}
        self.assertGreater(photos['4d2f70dadef4']['near'][1],0)
        self.assertEqual(photos['c72479781605']['near'][1],0)


if __name__=='__main__':
    unittest.main()
