-- Restaure les vidéos de la Web TV.
delete from public.tv_videos;

insert into public.tv_videos (title, video_url) values
('Jamie Miller - Babydoll', 'https://www.youtube.com/watch?v=HQoB61gvVOw&list=RDHQoB61gvVOw&start_radio=1'),
('STROMAE – SOUS LES MASQUES', 'https://www.youtube.com/watch?v=L_n2Cz6ZOp8&list=RDL_n2Cz6ZOp8&start_radio=1'),
('ELMATECO - Hallucination', 'https://www.youtube.com/watch?v=S3Ywv3Gzz8w&list=RDS3Ywv3Gzz8w&start_radio=1'),
('Sound Of Legend - I''m Still Standing', 'https://www.youtube.com/watch?v=vxA10lXlqeQ&list=PLA2G6VlHaguc'),
('Justice SZA Vs Anyma - "Flower In A Hurricane" Vs "Voices In My Head" (Djs From Mars GTA VI Mash-Up)', 'https://www.youtube.com/watch?v=Ui7YqDih9O8'),
('Tiësto & Reflekt ft Delline Bass - Need To Feel Loved', 'https://www.youtube.com/watch?v=sSicwfq9EjA&list=RDsSicwfq9EjA&start_radio=1'),
('INNA - No Help', 'https://www.youtube.com/watch?v=MHMwI1cK7mc'),
('Remady P&R - No Superstar', 'https://www.youtube.com/watch?v=UsyhCe0V9HM&list=RDUsyhCe0V9HM&start_radio=1'),
('Swedish House Mafia - One', 'https://www.youtube.com/watch?v=PkQ5rEJaTmk&list=RDPkQ5rEJaTmk&start_radio=1');
