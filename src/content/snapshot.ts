// Authentic content snapshot of the House of Ideas database (Supabase project used by houseofideas.club),
// read through its public REST API on 2026-12-12. Only publicly displayed data is kept: no applicant or
// newsletter rows, only reviews the club accepted, and the sponsor test row removed. When VITE_SUPABASE_URL and
// VITE_SUPABASE_ANON_KEY are set, src/lib/data.ts refreshes these collections live from the same tables.

export type Guest = { name: string; image: string | null; roles: string[] }
export type Sponsor = { name: string; image: string | null }
export type Tutor = { name: string; role: string; image: string | null }
export type ClubEvent = {
  id: number
  name: string
  description: string
  image: string
  location: string
  date: string
  start: string
  end: string
  available: boolean
  instagram: string
  visitors: number | null
  guests: Guest[]
  sponsors: Sponsor[]
}
export type Workshop = { id: number; name: string; description: string; date: string; start: string; end: string; available: boolean; tutor: Tutor | null }
export type Formation = { id: number; name: string; description: string; date: string; location: string; start: string; end: string; image: string; tutor: Tutor | null }
export type Review = { id: number; author: string; text: string }

export const EVENTS: ClubEvent[] = [
  {
    "id": 8,
    "name": "Open day: Hogwarts Edition",
    "description": "Open Day: Hogwarts Edition is a magical introduction to House of Ideas, where we turned our club into a school of magic and presented our departments, each representing a house of its own.\r\n\r\nA magician show and a Harry Potter scenes quiz kept the room spellbound, while we spoke about the one goal every member shares: self-development.\r\n\r\nIdeas are the real magic.",
    "image": "https://res.cloudinary.com/q2vdzjwe/image/upload/f_auto,q_auto/WhatsApp_Image_2026-11-26_at_16.30.24",
    "location": "University of Algiers 3, Dely Brahim Amphie S",
    "date": "2026-11-29",
    "start": "10:00",
    "end": "15:00",
    "available": false,
    "instagram": "https://www.instagram.com/p/DgIkF7ltGxk/",
    "visitors": 180,
    "guests": [],
    "sponsors": []
  },
  {
    "id": 7,
    "name": "E-Business 3",
    "description": "E-Business 3 is an exclusive event designed for students, entrepreneurs, and digital professionals passionate about the future of online business. This immersive experience combines expert-led talks, practical workshops, and real-world insights into smart systems, AI tools, and modern e-commerce strategies shaping the new generation of digital business.",
    "image": "https://res.cloudinary.com/dru1jauug/image/upload/v1769511001/events/crunsbnifeng6lm5zxp9.webp",
    "location": "University of Algiers 3, Dely Brahim Amphie S",
    "date": "2025-11-17",
    "start": "09:00",
    "end": "15:00",
    "available": false,
    "instagram": "https://www.instagram.com/reel/DRDLynhDbIK/?igsh=d3pwdG00NG9maWw1",
    "visitors": 200,
    "guests": [
      {
        "name": "Chahid Kari",
        "image": "https://res.cloudinary.com/dru1jauug/image/upload/v1769509527/guests/jr78fzk3lysbtijjpoyc.webp",
        "roles": []
      },
      {
        "name": "Walid Mahdi",
        "image": "https://res.cloudinary.com/dru1jauug/image/upload/v1769509576/guests/ptbykjjadt2qxav55kqv.webp",
        "roles": []
      },
      {
        "name": "Wanis Hadj Mohamed",
        "image": "https://res.cloudinary.com/dru1jauug/image/upload/v1769509696/guests/ffevykwcqhdgkaqfwf1a.webp",
        "roles": []
      },
      {
        "name": "Badreddine Chebil",
        "image": "https://res.cloudinary.com/dru1jauug/image/upload/v1769509613/guests/lj4qv3mxvkphqql1kyas.webp",
        "roles": []
      }
    ],
    "sponsors": [
      {
        "name": "Fi Delise",
        "image": "https://res.cloudinary.com/dru1jauug/image/upload/v1769510913/sponsors/n6fnhpcdisp3daulbge5.webp"
      },
      {
        "name": "Mimi Eclair Blida",
        "image": "https://res.cloudinary.com/dru1jauug/image/upload/v1769510853/sponsors/tvv3mnizkyjgiaqvpgwv.webp"
      },
      {
        "name": "Dhikra Decor",
        "image": "https://res.cloudinary.com/dru1jauug/image/upload/v1769510885/sponsors/jjdakmit63qh7x4ciz4e.webp"
      }
    ]
  },
  {
    "id": 6,
    "name": "Brandmaster",
    "description": "Brand Master is an exclusive event designed for marketing professionals, creative strategists, and entrepreneurs passionate about mastering the art of branding. This immersive experience combines expert-led workshops, insightful panel discussions, and networking opportunities with industry leaders.",
    "image": "https://res.cloudinary.com/dru1jauug/image/upload/v1733682842/events/p93zujz7exi2b91e3jwk.webp",
    "location": "University of Algiers 3, Dely Brahim Amphie S",
    "date": "2024-11-28",
    "start": "10:00",
    "end": "15:00",
    "available": false,
    "instagram": "https://www.instagram.com/p/DCxGF3ptVO9/",
    "visitors": 450,
    "guests": [
      {
        "name": "Chellali Islam",
        "image": "https://res.cloudinary.com/dru1jauug/image/upload/v1733699328/bg-aa84d23f-18e1-4ce0-a7b5-104ceabba065_i6uiue.webp",
        "roles": [
          "entrepreneur interested in e-commerce",
          "owner of oversize-dz & hijabi-dz"
        ]
      },
      {
        "name": "Benelmadjat Mohamed Naim",
        "image": "https://res.cloudinary.com/dru1jauug/image/upload/v1733698961/bg-cd082306-1058-474a-a018-9e9aed180d2a_dybfla.webp",
        "roles": [
          "entrepreneur- digital marketing coach"
        ]
      },
      {
        "name": "Zenati Walid",
        "image": "https://res.cloudinary.com/dru1jauug/image/upload/v1733699109/bg-497743ba-2590-45e8-9270-64ff0cf1f945_vdbm6a.webp",
        "roles": [
          "marketing consultant",
          "owner of le roi de smartphones"
        ]
      },
      {
        "name": "Fadel Farouk",
        "image": "https://res.cloudinary.com/dru1jauug/image/upload/v1733699835/bg-b0bb0ad1-8655-4da3-b3cb-9ba3470ce5eb_znceiq.webp",
        "roles": [
          "entrepreneur interested in ecommerce",
          "educational content creator"
        ]
      }
    ],
    "sponsors": [
      {
        "name": "Ab Emballage",
        "image": "https://res.cloudinary.com/dru1jauug/image/upload/v1733682757/sponsors/bfkq1pmwwxfplfbfg8e0.webp"
      }
    ]
  },
  {
    "id": 5,
    "name": "Octobre Rose",
    "description": "Octobre Rose is an annual campaign held every October to raise awareness about breast cancer and promote early detection, prevention, and support for patients.",
    "image": "https://res.cloudinary.com/dru1jauug/image/upload/v1733598739/AD_FIN_3_vjmpvn.webp",
    "location": "University of Algiers 3, Dely Brahim Amphie S",
    "date": "2024-10-23",
    "start": "09:00",
    "end": "12:30",
    "available": false,
    "instagram": "https://www.instagram.com/p/DBUSITttqPp/?igsh=bzdycmZ3Zzhrdjgy",
    "visitors": 200,
    "guests": [
      {
        "name": "DR Samy Zerrouki",
        "image": null,
        "roles": [
          "social media health advisor",
          "specializes in mental health and nutrition"
        ]
      },
      {
        "name": "DR Rekioua Sabrina",
        "image": null,
        "roles": [
          "specializes in Cardiology, Orthopedics, and Neurology",
          "Focus on patient-centered care"
        ]
      },
      {
        "name": "Amara Amina",
        "image": null,
        "roles": [
          "global health advocate",
          "certified trainer/chemist"
        ]
      }
    ],
    "sponsors": [
      {
        "name": "Softy",
        "image": "https://res.cloudinary.com/dru1jauug/image/upload/v1733604923/WhatsApp_Image_2024-12-07_at_6.37.03_PM_zcpbtr.webp"
      },
      {
        "name": "Inaya clinique",
        "image": "https://res.cloudinary.com/dru1jauug/image/upload/v1733604923/WhatsApp_Image_2024-12-07_at_6.37.08_PM_iq5ll6.webp"
      }
    ]
  },
  {
    "id": 4,
    "name": "Create by AI",
    "description": "Create by AI is an informative event dedicated\nto exploring the transformative role of artificial \nintelligence in the e-commerce landscape. the event \nfocuses on leveraging AI technologies to enhance operational \nefficiency and elevate customer experiences, you'll gain valuable insights into cutting-edge AI solutions \nthat optimize e-commerce strategies and drive sustainable business growth.",
    "image": "https://res.cloudinary.com/dru1jauug/image/upload/v1728659170/events/w0qpw2tylkapd4ozpuev.webp",
    "location": "University of Algiers 3, Dely Brahim",
    "date": "2024-05-02",
    "start": "09:00",
    "end": "13:00",
    "available": false,
    "instagram": "https://www.instagram.com/reel/C6zQzCdIa7Z/?igsh=MXZhaHk5dXVkb29vcg==",
    "visitors": 500,
    "guests": [
      {
        "name": "Ayoub Chetioui",
        "image": null,
        "roles": []
      },
      {
        "name": "Ali Mokrani",
        "image": null,
        "roles": []
      }
    ],
    "sponsors": [
      {
        "name": "Ayor",
        "image": null
      },
      {
        "name": "Maystro Delivery Services",
        "image": null
      }
    ]
  },
  {
    "id": 2,
    "name": "Ebusiness -02-",
    "description": "The second edition of the Ebusiness Conference is a leading event for freelance and e-commerce professionals. Building on the success of its first edition, it offers a platform for valuable insights, innovation, and networking. With engaging discussions and opportunities to connect, it’s a key event for those looking to stay ahead in these growing industries.",
    "image": "https://res.cloudinary.com/dru1jauug/image/upload/v1729637154/buisness-01-optimized_1_tqcig3.webp",
    "location": "University of Algiers 3, Dely Brahim",
    "date": "2024-02-25",
    "start": "08:30",
    "end": "14:00",
    "available": false,
    "instagram": "https://www.instagram.com/reel/C33QMUooJQF/?igsh=MWszeGsxc2VrOXlqNA==",
    "visitors": 400,
    "guests": [
      {
        "name": "Rami Youkana",
        "image": null,
        "roles": []
      },
      {
        "name": "Ilyes Derradji",
        "image": null,
        "roles": []
      },
      {
        "name": "Lotfi Karim Boukhelifa",
        "image": null,
        "roles": []
      }
    ],
    "sponsors": [
      {
        "name": "Code deco",
        "image": null
      },
      {
        "name": "ISR services",
        "image": null
      }
    ]
  },
  {
    "id": 3,
    "name": "Ecomexpo",
    "description": "EcomExpo is an engaging event that connects e-commerce professionals with students, offering an in-depth look at the future of commerce and the role of technology in driving sales. Through dynamic discussions and expert insights, the event equips attendees with the strategies and tools needed to excel in the fast-paced e-commerce landscape.",
    "image": "https://res.cloudinary.com/dru1jauug/image/upload/v1728514625/events/xictgpwlhz5sdmhcjpox.webp",
    "location": "University of Algiers 3, Dely Brahim",
    "date": "2023-11-29",
    "start": "09:00",
    "end": "13:00",
    "available": false,
    "instagram": "https://www.instagram.com/reel/C0Uqg5OIxDt/?igsh=MTlyamUwaDh5emswdw==",
    "visitors": 437,
    "guests": [
      {
        "name": "Abderrahim Adbellaoui",
        "image": null,
        "roles": []
      },
      {
        "name": "Chakib Kouidri",
        "image": null,
        "roles": []
      },
      {
        "name": "Ziane Achour Abderrahmane",
        "image": null,
        "roles": []
      }
    ],
    "sponsors": []
  },
  {
    "id": 1,
    "name": "Ebusiness -01-",
    "description": "Ebusiness Conference is a leading platform bringing together experts and innovators in the freelance and e-commerce sectors. With past editions drawing in over 500 participants, the event has become a cornerstone for knowledge exchange and professional networking. It offers valuable insights, fosters connections, and drives growth, making it an essential gathering for those looking to stay ahead in these dynamic industries.",
    "image": "https://res.cloudinary.com/dru1jauug/image/upload/v1728499276/events/lzfy8fqucly2n2wp8kjq.webp",
    "location": "University of Algiers 3, Dely Brahim",
    "date": "2022-12-08",
    "start": "09:30",
    "end": "12:30",
    "available": false,
    "instagram": "https://www.instagram.com/reel/Cl60QcUI-4w/?igsh=MWNuZ2xzcm1mb2Jz",
    "visitors": 320,
    "guests": [
      {
        "name": "Rami Youkana",
        "image": null,
        "roles": []
      },
      {
        "name": "Zakaria Bel Abbas",
        "image": null,
        "roles": []
      }
    ],
    "sponsors": []
  }
]

export const WORKSHOPS: Workshop[] = [
  {
    "id": 88,
    "name": "Project Management & enterprise communication",
    "description": "Project Management and Enterprise Communication workshop designed to equip participants with the essential skills to manage projects effectively and communicate with impact within professional environments.",
    "date": "2025-04-09",
    "start": "09:00",
    "end": "15:00",
    "available": false,
    "tutor": {
      "name": "Nessaibi Saddek",
      "role": "Tourism and Hospitality Marketing Consultant",
      "image": null
    }
  },
  {
    "id": 87,
    "name": "Brand Creation",
    "description": "HOUSE OF IDEAS Club is thrilled to invite you to an exclusive workshop led by Mr. Anes Yasser Ouchouche, founder of Digital Marketing Solutions. As a seasoned expert in brand development and a trusted mentor in online success, Mr. Ouchouche will share powerful strategies to elevate your digital presence, build impactful brands, and navigate the world of digital marketing with confidence.",
    "date": "2025-04-07",
    "start": "12:30",
    "end": "15:30",
    "available": false,
    "tutor": {
      "name": "Anes yesser ouchouche",
      "role": "brand builder",
      "image": "https://res.cloudinary.com/dru1jauug/image/upload/v1750616244/tutors/va69idgx4tl1w7ecuvrp.webp"
    }
  },
  {
    "id": 86,
    "name": "Mastering Refining Raw Material",
    "description": "Learn essential editing techniques, explore creative tools, and get hands-on with real-time projects.",
    "date": "2025-02-22",
    "start": "10:00",
    "end": "15:00",
    "available": false,
    "tutor": {
      "name": "Fatah chafaa",
      "role": "Video editor",
      "image": null
    }
  },
  {
    "id": 59,
    "name": "Pc Compta",
    "description": "learn the fundamentals of using the program \"PC COMPTA\"",
    "date": "2024-06-13",
    "start": "12:30",
    "end": "16:00",
    "available": false,
    "tutor": {
      "name": "ecole soufi",
      "role": "ecole soufi",
      "image": null
    }
  },
  {
    "id": 60,
    "name": "Freelancing & Client Handling",
    "description": "Discover effective client acquisition strategies, time management tips, and pricing techniques, all tailored to freelancers looking to thrive in a competitive market.\"",
    "date": "2024-04-22",
    "start": "10:00",
    "end": "12:30",
    "available": false,
    "tutor": {
      "name": "zakariaa haram",
      "role": "zakariaa haram",
      "image": null
    }
  },
  {
    "id": 61,
    "name": "Project Management",
    "description": "master the tools and techniques for planning, executing, and delivering successful projects",
    "date": "2024-02-18",
    "start": "10:30",
    "end": "14:00",
    "available": false,
    "tutor": {
      "name": "maya ait aissi",
      "role": "maya ait aissi",
      "image": null
    }
  },
  {
    "id": 62,
    "name": "Public Speaking",
    "description": "Learn how to craft engaging speeches, connect with your audience, and deliver presentations with clarity and impact, whether you're speaking in front of a small group or a large crowd",
    "date": "2023-12-16",
    "start": "10:00",
    "end": "14:30",
    "available": false,
    "tutor": {
      "name": "toufik kourta",
      "role": "toufik kourta",
      "image": null
    }
  },
  {
    "id": 69,
    "name": "Create Business",
    "description": "From developing a solid business plan to understanding market strategies and financial management, this workshop will equip you with the tools to launch and grow your own venture",
    "date": "2023-12-11",
    "start": "10:00",
    "end": "15:00",
    "available": false,
    "tutor": {
      "name": "zayed leguet abdel djalil salah",
      "role": "zayed leguet abdel djalil salah",
      "image": null
    }
  },
  {
    "id": 77,
    "name": "Soft Skills & Web Software Development",
    "description": "Elevate your career in our combined Soft Skills and Web Development workshop. Enhance your technical web development skills while also learning essential soft skills like communication, teamwork, and problem-solving, crucial for effective collaboration in tech environments",
    "date": "2023-11-28",
    "start": "10:00",
    "end": "16:00",
    "available": false,
    "tutor": {
      "name": "chaib sonia rayan",
      "role": "chaib sonia rayan",
      "image": null
    }
  },
  {
    "id": 70,
    "name": "Start-Up & Businesses",
    "description": "Gain insights on marketing, customer retention, budgeting, and scaling, tailored specifically to the needs of small business owners and entrepreneurs",
    "date": "2023-11-26",
    "start": "12:30",
    "end": "16:00",
    "available": false,
    "tutor": {
      "name": "larbichrif ibrahim",
      "role": "larbichrif ibrahim",
      "image": null
    }
  },
  {
    "id": 71,
    "name": "Soft Skills Training",
    "description": "Enhance your interpersonal and professional abilities in our soft skills workshop. Learn key skills like communication, teamwork, adaptability, and emotional intelligence to improve your workplace interactions and boost your career success.",
    "date": "2023-11-07",
    "start": "09:00",
    "end": "13:00",
    "available": false,
    "tutor": {
      "name": "ikram zoubir",
      "role": "ikram zoubir",
      "image": null
    }
  },
  {
    "id": 72,
    "name": "Photography & Videography",
    "description": "Unlock your creative potential in our photography workshop. Learn essential techniques in camera settings to capture stunning images, whether you're a beginner or looking to refine your photography skills",
    "date": "2023-06-17",
    "start": "12:30",
    "end": "15:00",
    "available": false,
    "tutor": {
      "name": "merouane chibaane",
      "role": "merouane chibaane",
      "image": null
    }
  },
  {
    "id": 73,
    "name": "Web Development & Digital Marketing",
    "description": "Master the essentials of building and promoting websites in our Web Development & Digital Marketing workshop. Learn how to create functional, responsive websites while gaining key insights into SEO, social media, and online advertising to drive traffic and grow your digital presence",
    "date": "2023-06-13",
    "start": "10:00",
    "end": "16:00",
    "available": false,
    "tutor": {
      "name": "mohamed amine abla",
      "role": "mohamed amine abla",
      "image": null
    }
  },
  {
    "id": 74,
    "name": "Graphic Design & Creativity",
    "description": "Unleash your creativity in our graphic design workshop. Learn the fundamentals of design principles, color theory, typography, and industry-standard tools like Adobe Creative Suite to create visually compelling graphics for print and digital platforms",
    "date": "2023-06-10",
    "start": "10:30",
    "end": "14:00",
    "available": false,
    "tutor": {
      "name": "aiadi abdellah",
      "role": "aiadi abdellah",
      "image": null
    }
  },
  {
    "id": 75,
    "name": "Mastering Microsoft Office",
    "description": "Boost your productivity with our Word, Excel, and PowerPoint workshop. Learn essential skills in document creation, data analysis, and presentation design to enhance your efficiency and professionalism in the workplace",
    "date": "2023-03-16",
    "start": "10:00",
    "end": "13:00",
    "available": false,
    "tutor": {
      "name": "ghribi younes",
      "role": "ghribi younes",
      "image": null
    }
  },
  {
    "id": 76,
    "name": "Art of Visualisation",
    "description": "Join our graphic design workshop to explore the art of visual communication. Gain hands-on experience with design software, learn essential techniques in layout and branding, and develop the skills to create eye-catching designs for various media",
    "date": "2023-03-09",
    "start": "10:30",
    "end": "14:00",
    "available": false,
    "tutor": {
      "name": "aiadi abdellah",
      "role": "aiadi abdellah",
      "image": null
    }
  }
]

export const FORMATIONS: Formation[] = [
  {
    "id": 7,
    "name": "Pc Compta",
    "description": "Want to gain a clear and practical understanding of payroll management? During this formation, you will learn the fundamentals of payroll processing, understand how to work with PC PAIE / PC COMPTA software, and gain hands-on skills through guided examples and real-use scenarios.",
    "date": "2025-12-18",
    "location": "Bluemind Academy",
    "start": "09:30",
    "end": "16:30",
    "image": "https://res.cloudinary.com/dhumjeo3g/image/upload/v1770674320/paie_compta_nwrek2.jpg",
    "tutor": {
      "name": "Yasmine Sadeg",
      "role": "Expert Accountant",
      "image": null
    }
  },
  {
    "id": 8,
    "name": "Commercial Communication & Negotiation",
    "description": "Commercial Communication & Negotiation is a practical training focused on building persuasive communication, understanding client needs, and closing deals with confidence.\nIt develops negotiation strategies, objection handling, and win-win outcomes.\nIdeal for professionals who want to strengthen relationships and boost sales performance.",
    "date": "2025-11-02",
    "location": "Aya Academy",
    "start": "09:00",
    "end": "15:00",
    "image": "https://res.cloudinary.com/dhumjeo3g/image/upload/v1770674323/communication_1_ox0rfx.jpg",
    "tutor": {
      "name": "Aïcha Abdelmalek",
      "role": "B2B sales and marketing strategy expert",
      "image": null
    }
  },
  {
    "id": 3,
    "name": "Public Speaking",
    "description": "Boost your confidence and skills in public speaking! This one-day training covers essential techniques for effective communication, audience engagement, and overcoming stage fright. Practice in a supportive setting with expert guidance and feedback.",
    "date": "2024-11-05",
    "location": "school al Qalam- Dely brahim",
    "start": "08:30",
    "end": "16:30",
    "image": "https://res.cloudinary.com/dru1jauug/image/upload/v1731801663/publicspeaking_dv6wqx.jpg",
    "tutor": {
      "name": "school al Qalam",
      "role": "school al Qalam",
      "image": null
    }
  },
  {
    "id": 2,
    "name": "Soft Skills Training",
    "description": "Join us to boost key soft skills like communication, teamwork, and leadership! Complete this short form to let us know your goals and preferences, so we can shape a training experience that meets your needs",
    "date": "2024-10-27",
    "location": "WeOneAcedemy - Ain Naaja",
    "start": "09:00",
    "end": "16:00",
    "image": "https://res.cloudinary.com/dru1jauug/image/upload/v1731801664/softskills_igousl.jpg",
    "tutor": {
      "name": "Ikram zoubir",
      "role": "Soft skill trainer",
      "image": null
    }
  }
]

export const REVIEWS: Review[] = [
  {
    "id": 17,
    "author": "nathen thunder chiiiiikor IT",
    "text": "Hii cluuuuub house of zawalia o alamiaaa"
  },
  {
    "id": 20,
    "author": "khedim abdelmalik mohamed",
    "text": "HI CLUB THE GOAT"
  },
  {
    "id": 22,
    "author": "Hiba",
    "text": "HIIII CLUUUUBBB💗💗"
  },
  {
    "id": 23,
    "author": "Mouhcene zawali",
    "text": "TEST TEST , IT IS THE BEST"
  },
  {
    "id": 25,
    "author": "Lunaaaaaa YAW",
    "text": "FROM EST TO WEST AI IS THE BEST"
  },
  {
    "id": 26,
    "author": "Lamia",
    "text": "Hi family we are the best 😌🫶🏼"
  },
  {
    "id": 27,
    "author": "asmaa",
    "text": "HI CLUB The best in history >"
  },
  {
    "id": 28,
    "author": "Boudjelti yasmine",
    "text": "IT is the best without any doubt 💜"
  },
  {
    "id": 29,
    "author": "Boudjelti yasmine",
    "text": "Hi mon amouuuur 😭🎀💜"
  },
  {
    "id": 31,
    "author": "from all commercial members",
    "text": "House of ideas  is nurturing student talents  through workshops , events , projects  and mentorships . we empower members  to innovate in entrepreneurship and science while fostering  a collaborative  learning environment ."
  },
  {
    "id": 33,
    "author": "mira",
    "text": "the best members in the best club , love you all ❤️"
  },
  {
    "id": 38,
    "author": "Bendjedi Sabrina",
    "text": "As an active member, all I can say is that being part of this journey has been nothing short of amazing. Every day, I’ve had the chance to learn something new, challenge myself. The trainings and workshops were incredibly enriching, equipping me with skills and memories that I’ll carry forever. Here's to even greater success in the future, inshallah. Proud to be part of the HI family! ❤️✨"
  },
  {
    "id": 39,
    "author": "Yasmine",
    "text": "Test test HI is the besttt ✨✨🏃‍♀️"
  },
  {
    "id": 40,
    "author": "Bdro mk",
    "text": "BEST CLUB EVER <3"
  },
  {
    "id": 42,
    "author": "DEHIIIIN",
    "text": "TEST TEST... IT is OBVIOUSLY  THE BEST😝"
  },
  {
    "id": 43,
    "author": "Billel",
    "text": "TEST TEST IT IS THE BEST"
  }
]

export const SPONSORS: Sponsor[] = [
  {
    "name": "ISR services",
    "image": null
  },
  {
    "name": "Ayor",
    "image": null
  },
  {
    "name": "Inaya clinique",
    "image": "https://res.cloudinary.com/dru1jauug/image/upload/v1733604923/WhatsApp_Image_2024-12-07_at_6.37.08_PM_iq5ll6.webp"
  },
  {
    "name": "Softy",
    "image": "https://res.cloudinary.com/dru1jauug/image/upload/v1733604923/WhatsApp_Image_2024-12-07_at_6.37.03_PM_zcpbtr.webp"
  },
  {
    "name": "Ab Emballage",
    "image": "https://res.cloudinary.com/dru1jauug/image/upload/v1733682757/sponsors/bfkq1pmwwxfplfbfg8e0.webp"
  },
  {
    "name": "Maystro Delivery Services",
    "image": null
  },
  {
    "name": "Mimi Eclair Blida",
    "image": "https://res.cloudinary.com/dru1jauug/image/upload/v1769510853/sponsors/tvv3mnizkyjgiaqvpgwv.webp"
  },
  {
    "name": "Dhikra Decor",
    "image": "https://res.cloudinary.com/dru1jauug/image/upload/v1769510885/sponsors/jjdakmit63qh7x4ciz4e.webp"
  },
  {
    "name": "Fi Delise",
    "image": "https://res.cloudinary.com/dru1jauug/image/upload/v1769510913/sponsors/n6fnhpcdisp3daulbge5.webp"
  },
  {
    "name": "Code deco",
    "image": null
  }
]
