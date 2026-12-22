"""Longitudinal stations in metres, referenced to the middle of the wheelbase.

bias places the ends relative to the axles. The greenhouse is bounded by cowl,
roofstart, roofback and deck. pillar is the fraction of maximum body width.
"""
styles={
 's13':dict(),
 's14':dict(bias=.012,hood=.657,tail=.836,belt=.851,back=.884,cowl=.71,deck=-1.65,roofstart=-.043,roofback=-.904,pillar=.758,taper=.054,sweep=.205,door=-.57,soft=.72,rearpost=.19),
 's15':dict(bias=-.008,hood=.627,tail=.864,belt=.847,back=.907,cowl=.695,deck=-1.623,roofstart=-.1,roofback=-.845,pillar=.713,taper=.068,sweep=.256,door=-.595,soft=1,rearpost=.269),
 '180sx':dict(bias=.004,hood=.588,tail=.839,belt=.804,back=.875,cowl=.638,deck=-1.968,roofstart=-.159,roofback=-.82,pillar=.744,taper=.048,sweep=.222,door=-.615,soft=.467,rearpost=.231,hatch=True,popup=True),
 'r32':dict(bias=-.024,hood=.665,tail=.875,belt=.841,back=.921,cowl=.754,deck=-1.648,roofstart=.004,roofback=-.917,pillar=.76,taper=.041,sweep=.179,door=-.56,soft=.405,rearpost=.234,hip=.033),
 'r34':dict(bias=-.006,hood=.728,tail=.936,belt=.889,back=.971,cowl=.749,deck=-1.666,roofstart=-.014,roofback=-1.02,pillar=.782,taper=.051,sweep=.163,door=-.628,soft=.368,rearpost=.251,hip=.041),
 '350z':dict(bias=.036,hood=.61,tail=.882,belt=.897,back=.945,cowl=.667,deck=-1.877,roofstart=-.197,roofback=-.703,pillar=.675,taper=.096,sweep=.297,door=-.68,soft=1.14,rearpost=.312,hip=.049,hatch=True,bubble=.076,two=True),
 'ae86':dict(bias=-.051,hood=.666,tail=.799,belt=.776,back=.842,cowl=.671,deck=-1.882,roofstart=.062,roofback=-.922,pillar=.779,taper=.027,sweep=.085,door=-.57,soft=.119,rearpost=.127,hatch=True,popup=True),
 'supra':dict(bias=.043,hood=.566,tail=.888,belt=.847,back=.959,cowl=.493,deck=-1.891,roofstart=-.269,roofback=-.942,pillar=.683,taper=.107,sweep=.297,door=-.794,soft=1.11,rearpost=.306,hip=.048,hatch=True,bubble=.081),
 'jzx100':dict(bias=-.064,hood=.705,tail=.889,belt=.879,back=.931,cowl=.789,deck=-1.731,roofstart=.058,roofback=-1.101,pillar=.759,taper=.05,sweep=.154,door=-.258,soft=.615,rearpost=.209,sedan=True),
 'fc':dict(bias=.027,hood=.589,tail=.804,belt=.781,back=.835,cowl=.55,deck=-1.984,roofstart=-.149,roofback=-.934,pillar=.716,taper=.042,sweep=.186,door=-.705,soft=.369,rearpost=.119,hatch=True,popup=True),
 'fd':dict(bias=.047,hood=.536,tail=.824,belt=.794,back=.904,cowl=.447,deck=-1.834,roofstart=-.291,roofback=-.808,pillar=.655,taper=.116,sweep=.321,door=-.767,soft=1.23,rearpost=.257,hatch=True,popup=True,hip=.069,bubble=.093),
 'na':dict(bias=-.024,hood=.577,tail=.722,belt=.758,back=.758,cowl=.49,deck=-.826,roofstart=-.068,roofback=-.68,pillar=.784,taper=.091,sweep=.193,door=-.665,soft=.87,popup=True,open=True,two=True),
 's2000':dict(bias=.034,hood=.638,tail=.863,belt=.868,back=.901,cowl=.339,deck=-.914,roofstart=-.344,roofback=-.762,pillar=.729,taper=.081,sweep=.254,door=-.778,soft=.996,hip=.032,open=True,two=True),
 'evo9':dict(bias=.066,hood=.735,tail=.946,belt=.903,back=.968,cowl=.856,deck=-1.703,roofstart=.159,roofback=-1.014,pillar=.762,taper=.061,sweep=.207,door=-.159,soft=.691,rearpost=.184,hip=.033,sedan=True),
 'sti':dict(bias=.057,hood=.734,tail=.907,belt=.896,back=.967,cowl=.826,deck=-1.669,roofstart=.074,roofback=-1.007,pillar=.789,taper=.057,sweep=.216,door=-.159,soft=.768,rearpost=.18,hip=.042,sedan=True),
 'e36':dict(bias=-.089,hood=.719,tail=.883,belt=.854,back=.936,cowl=.621,deck=-1.691,roofstart=-.031,roofback=-1.08,pillar=.766,taper=.047,sweep=.142,door=-.69,soft=.341,rearpost=.225,lhd=True),
 'e46':dict(bias=-.061,hood=.728,tail=.929,belt=.883,back=.964,cowl=.688,deck=-1.725,roofstart=-.07,roofback=-1.071,pillar=.771,taper=.055,sweep=.197,door=-.671,soft=.763,rearpost=.271,hip=.034,lhd=True),
 'mustang':dict(bias=-.021,hood=.829,tail=.955,belt=.97,back=1.019,cowl=.596,deck=-1.837,roofstart=-.156,roofback=-.993,pillar=.774,taper=.052,sweep=.128,door=-.752,soft=.397,rearpost=.396,hip=.033,lhd=True)
}


# Body sculpture controls, all offsets in metres. The side cut is the depth
# of the door scallop. The rear crown and roof values set the fastback sweep.
#              waist  front  rear   glass  crown  sweep  bodyside   radius
forms={
 's13':       (.012, .015, .014, .018, .019, .023, .615, .078),
 's14':       (.021, .022, .026, .037, .041, .049, .656, .147),
 's15':       (.024, .029, .036, .045, .055, .072, .689, .157),
 '180sx':     (.015, .018, .022, .023, .041, .046, .606, .088),
 'r32':       (.018, .033, .042, .023, .029, .039, .645, .094),
 'r34':       (.017, .045, .059, .025, .024, .036, .698, .072),
 '350z':      (.046, .052, .061, .071, .091, .125, .654, .228),
 'ae86':      (.007, .013, .012, .006, .011, .009, .538, .055),
 'supra':     (.044, .051, .063, .067, .072, .109, .642, .216),
 'jzx100':    (.012, .017, .022, .031, .042, .052, .678, .121),
 'fc':        (.023, .033, .038, .022, .038, .038, .609, .086),
 'fd':        (.054, .061, .073, .088, .104, .154, .626, .249),
 'na':        (.024, .031, .035, .041, .031, .056, .562, .189),
 's2000':     (.039, .051, .057, .052, .058, .089, .679, .166),
 'evo9':      (.02,  .038, .044, .029, .039, .048, .681, .119),
 'sti':       (.017, .04,  .046, .041, .052, .062, .664, .122),
 'e36':       (.016, .021, .021, .019, .022, .031, .622, .071),
 'e46':       (.027, .037, .049, .045, .052, .062, .681, .136),
 'mustang':   (.028, .032, .053, .022, .039, .047, .729, .099)
}
