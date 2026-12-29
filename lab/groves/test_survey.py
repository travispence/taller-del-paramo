"""Run from this directory with python3 -B -m unittest."""
import unittest
import numpy as np
from survey import classify


class Groves(unittest.TestCase):
    def setUp(self):
        shape = (24, 36)
        self.samples = np.stack([np.full(shape,n,'f4') for n in (64,90,91,8)])
        self.grids = [np.full(shape,n,'f4') for n in (3800,20,0,3,0,1)]
        self.valid = np.ones(shape,bool)

    def result(self):
        return classify(self.samples,self.grids,self.valid)

    def test_support_stops_at_two_cells(self):
        self.grids[4][10,10] = 64
        c = self.result()
        self.assertEqual(c[10,12],2)
        self.assertEqual(c[10,13],1)

    def test_veto(self):
        for i,v in enumerate([3360,49,1,5,0,4]):
            if i!=4:
                self.grids[i][10,i]=v
        self.valid[10,4]=False
        self.assertFalse(self.result()[10,:6].any())

    def test_no_seed_in_shadow_or_isolated_speck(self):
        self.samples[:3,:,:]=np.array([14,30,40])[:,None,None]
        self.samples[:3,4:6,5:7]=np.array([60,88,90])[:,None,None]
        self.assertFalse(self.result().any())


if __name__=='__main__':
    unittest.main()
