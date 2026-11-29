import psycopg2
import secrets
import sys

def generate_token():
    return secrets.token_hex(6)

def run():
    conn = psycopg2.connect(dbname="lanswitchdb", user="postgres")
    cur = conn.cursor()

    print("--- 1. Updating Charlotte (Episode 1) Media 17 ---")
    cur.execute("""
        UPDATE "Medias"
        SET "Title" = 'Charlotte - 1-qism',
            "Description" = 'Charlotte anime serialining 1-qismi.',
            "VideoUrl" = 'https://pub-5deb0ec8de0b43cf878f565588c0d10f.r2.dev/anime_videos/EP%2001%20@english_dub_anime.mp4',
            "SourceType" = 'Upload',
            "CreatorUserId" = 3,
            "ThumbnailUrl" = 'https://pub-5deb0ec8de0b43cf878f565588c0d10f.r2.dev/images/7ed0b6c1-f895-48e8-93e6-ab2dcb1510c8.jpg',
            "DurationSeconds" = 1440,
            "DurationalMinutes" = 24,
            "IsFilm" = false,
            "Level" = 'A1',
            "LanguageId" = 2,
            "IsPublished" = true
        WHERE "Id" = 17;
    """)

    cur.execute("""
        UPDATE "Subtitles"
        SET "MediaId" = 17
        WHERE "Id" >= 12608 AND "Id" <= 12886;
    """)

    # Charlotte episode subtitle ranges (verified with video audio timestamps)
    charlotte_episodes_data = [
        # (ep_num, min_id, max_id, file_suffix, title)
        (2, 5700, 5946, 'EP%2002%20@english_dub_anime.mp4', 'Charlotte - 2-qism'),
        (3, 5947, 6171, 'EP%2003%20@english_dub_anime.mp4', 'Charlotte - 3-qism'),
        (4, 6172, 6422, 'EP%2004%20@english_dub_anime.mp4', 'Charlotte - 4-qism'),
        (5, 6423, 6680, 'EP%2005%20@english_dub_anime.mp4', 'Charlotte - 5-qism'),
        (6, 6681, 6935, 'EP%2006%20@english_dub_anime.mp4', 'Charlotte - 6-qism'),
        (7, 7172, 7407, 'EP%2007%20@english_dub_anime.mp4', 'Charlotte - 7-qism'),
        (8, 7408, 7693, 'EP%2008%20@english_dub_anime.mp4', 'Charlotte - 8-qism'),
        (9, 7694, 7957, 'EP%2009%20@english_dub_anime.mp4', 'Charlotte - 9-qism'),
        (10, 7958, 8286, 'EP%2010%20@english_dub_anime.mp4', 'Charlotte - 10-qism'),
        (11, 8287, 8582, 'EP%2011%20@english_dub_anime.mp4', 'Charlotte - 11-qism'),
        (12, 8583, 8903, 'EP%2012%20@english_dub_anime.mp4', 'Charlotte - 12-qism'),
        (13, 8904, 9145, 'EP%2013%20@english_dub_anime.mp4', 'Charlotte - 13-qism'),
        (14, 9146, 9426, 'Special%20EP%20@english_dub_anime.mp4', 'Charlotte - Maxsus qism (Special)')
    ]

    charlotte_media_ids = [17]

    print("--- 2. Creating Charlotte Episodes 2..14 ---")
    for ep_num, min_id, max_id, file_suffix, title in charlotte_episodes_data:
        # Check if already created
        cur.execute("SELECT \"Id\" FROM \"Medias\" WHERE \"Title\" = %s LIMIT 1;", (title,))
        row = cur.fetchone()
        if row:
            media_id = row[0]
            print(f"  Episode {ep_num} already exists (Id {media_id})")
        else:
            token = generate_token()
            video_url = f"https://pub-5deb0ec8de0b43cf878f565588c0d10f.r2.dev/anime_videos/{file_suffix}"
            desc = f"Charlotte anime serialining {ep_num}-qismi."
            cur.execute("""
                INSERT INTO \"Medias\" (
                    \"Title\", \"Description\", \"SourceType\", \"CreatorUserId\",
                    \"VideoUrl\", \"Level\", \"ThumbnailUrl\", \"DurationalMinutes\",
                    \"DurationSeconds\", \"IsFilm\", \"IsPublished\", \"LanguageId\",
                    \"CreatedAt\", \"ViewsCount\", \"PopularityScore\", \"TrendingScore\",
                    \"EmbeddingStatus\", \"Token\"
                ) VALUES (
                    %s, %s, 'Upload', 3,
                    %s, 'A1', 'https://pub-5deb0ec8de0b43cf878f565588c0d10f.r2.dev/images/7ed0b6c1-f895-48e8-93e6-ab2dcb1510c8.jpg', 24,
                    1440, false, true, 2,
                    CURRENT_TIMESTAMP, 0, 0, 0,
                    'Pending', %s
                ) RETURNING \"Id\";
            """, (title, desc, video_url, token))
            media_id = cur.fetchone()[0]
            print(f"  Created Episode {ep_num} (Id {media_id}, Token {token})")

        charlotte_media_ids.append(media_id)

        # Update subtitles to point to this media_id
        cur.execute("""
            UPDATE "Subtitles"
            SET "MediaId" = %s
            WHERE "Id" >= %s AND "Id" <= %s;
        """, (media_id, min_id, max_id))
        print(f"    Linked subtitles {min_id}..{max_id} -> Media {media_id}")

    print("--- 3. Creating/Updating Charlotte Playlist (Type: Serial) ---")
    cur.execute("SELECT \"Id\" FROM \"Playlists\" WHERE \"Title\" = 'Charlotte' LIMIT 1;")
    row = cur.fetchone()
    if row:
        charlotte_playlist_id = row[0]
        cur.execute("""
            UPDATE "Playlists"
            SET "Type" = 'Serial',
                "ItemsCount" = %s,
                "ThumbnailUrl" = 'https://pub-5deb0ec8de0b43cf878f565588c0d10f.r2.dev/images/7ed0b6c1-f895-48e8-93e6-ab2dcb1510c8.jpg'
            WHERE "Id" = %s;
        """, (len(charlotte_media_ids), charlotte_playlist_id))
    else:
        cur.execute("""
            INSERT INTO "Playlists" (
                "Title", "Description", "ThumbnailUrl", "Type",
                "CreatorUserId", "LanguageId", "Level", "ItemsCount",
                "ViewsCount", "IsPublished", "CreatedAt"
            ) VALUES (
                'Charlotte',
                'Juda kam o''smir o''g''il-qizlar maxsus qobiliyatlarni kashf etadilar. Yu Otasaka shunday o''g''il bolalardan biri, ammo u o''z qobiliyatlaridan boshqalarning xabarisiz qoniqarli maktab hayotini o''tkazish uchun foydalanadi. Bir kuni uning oldida Nao Tomori ismli qiz to''satdan paydo bo''ladi.',
                'https://pub-5deb0ec8de0b43cf878f565588c0d10f.r2.dev/images/7ed0b6c1-f895-48e8-93e6-ab2dcb1510c8.jpg',
                'Serial',
                3, 2, 'A1', %s,
                0, true, CURRENT_TIMESTAMP
            ) RETURNING "Id";
        """, (len(charlotte_media_ids),))
        charlotte_playlist_id = cur.fetchone()[0]

    # Re-link PlaylistItems
    cur.execute("DELETE FROM \"PlaylistItems\" WHERE \"PlaylistId\" = %s;", (charlotte_playlist_id,))
    for order, mid in enumerate(charlotte_media_ids, 1):
        cur.execute("""
            INSERT INTO "PlaylistItems" ("PlaylistId", "MediaId", "OrderIndex", "CreatedAt")
            VALUES (%s, %s, %s, CURRENT_TIMESTAMP);
        """, (charlotte_playlist_id, mid, order))
    print(f"  Linked {len(charlotte_media_ids)} episodes to Charlotte Playlist (Id {charlotte_playlist_id})")

    print("\n--- 4. Updating Hugging Face Course Media 18 ---")
    cur.execute("""
        UPDATE "Medias"
        SET "Title" = 'Hugging Face Course - 1-qism: Welcome to the Course',
            "Description" = 'All videos from the Hugging Face Course: hf.co/course. Introduction to the Hugging Face ecosystem, Transformers, and Datasets.',
            "VideoUrl" = 'https://www.youtube.com/watch?v=TmZ4RCXYsTQ',
            "YouTubeVideoId" = 'TmZ4RCXYsTQ',
            "YouTubeChannelName" = 'Hugging Face',
            "SourceType" = 'YouTube',
            "CreatorUserId" = NULL,
            "ThumbnailUrl" = 'https://i.ytimg.com/vi/TmZ4RCXYsTQ/hqdefault.jpg',
            "DurationSeconds" = 155,
            "DurationalMinutes" = 3,
            "IsFilm" = false,
            "Level" = 'B2',
            "LanguageId" = 2,
            "IsPublished" = true
        WHERE "Id" = 18;
    """)

    hf_episodes_data = [
        # (title, yt_id, dur_sec, desc)
        (
            'Hugging Face Course - 2-qism: What is Transfer Learning?',
            '00GKzGyWFEs',
            168,
            'Understanding transfer learning, pre-training, fine-tuning, and transformer representations.'
        ),
        (
            'Hugging Face Course - 3-qism: How do Transformers work?',
            'TQQlZhbC5ps',
            180,
            'Architectures of Transformer models: Encoders, Decoders, and Sequence-to-Sequence models.'
        ),
        (
            'Hugging Face Course - 4-qism: Behind the Pipeline',
            '1pedAIvTWXk',
            260,
            'Step by step breakdown of what happens behind the pipeline function: Tokenizers, Models, and Post-processing.'
        )
    ]

    hf_media_ids = [18]

    print("--- 5. Creating Hugging Face Course Additional Episodes ---")
    for title, yt_id, dur_sec, desc in hf_episodes_data:
        cur.execute("SELECT \"Id\" FROM \"Medias\" WHERE \"YouTubeVideoId\" = %s LIMIT 1;", (yt_id,))
        row = cur.fetchone()
        if row:
            media_id = row[0]
            print(f"  Hugging Face ep already exists: {title} (Id {media_id})")
        else:
            token = generate_token()
            thumb = f"https://i.ytimg.com/vi/{yt_id}/hqdefault.jpg"
            video_url = f"https://www.youtube.com/watch?v={yt_id}"
            cur.execute("""
                INSERT INTO \"Medias\" (
                    \"Title\", \"Description\", \"SourceType\", \"CreatorUserId\",
                    \"YouTubeVideoId\", \"YouTubeChannelName\",
                    \"VideoUrl\", \"Level\", \"ThumbnailUrl\", \"DurationalMinutes\",
                    \"DurationSeconds\", \"IsFilm\", \"IsPublished\", \"LanguageId\",
                    \"CreatedAt\", \"ViewsCount\", \"PopularityScore\", \"TrendingScore\",
                    \"EmbeddingStatus\", \"Token\"
                ) VALUES (
                    %s, %s, 'YouTube', NULL,
                    %s, 'Hugging Face',
                    %s, 'B2', %s, %s,
                    %s, false, true, 2,
                    CURRENT_TIMESTAMP, 0, 0, 0,
                    'Pending', %s
                ) RETURNING \"Id\";
            """, (title, desc, yt_id, video_url, thumb, round(dur_sec / 60), dur_sec, token))
            media_id = cur.fetchone()[0]
            print(f"  Created Hugging Face ep: {title} (Id {media_id}, Token {token})")

        hf_media_ids.append(media_id)

    print("--- 6. Creating/Updating Hugging Face Course Playlist (Type: Tutorial) ---")
    cur.execute("SELECT \"Id\" FROM \"Playlists\" WHERE \"Title\" = 'Hugging Face Course' LIMIT 1;")
    row = cur.fetchone()
    if row:
        hf_playlist_id = row[0]
        cur.execute("""
            UPDATE "Playlists"
            SET "Type" = 'Tutorial',
                "ItemsCount" = %s,
                "ThumbnailUrl" = 'https://pub-5deb0ec8de0b43cf878f565588c0d10f.r2.dev/images/9245186d-a9a9-47cd-a873-55cacb045b48.jpg'
            WHERE "Id" = %s;
        """, (len(hf_media_ids), hf_playlist_id))
    else:
        cur.execute("""
            INSERT INTO "Playlists" (
                "Title", "Description", "ThumbnailUrl", "Type",
                "CreatorUserId", "LanguageId", "Level", "ItemsCount",
                "ViewsCount", "IsPublished", "CreatedAt"
            ) VALUES (
                'Hugging Face Course',
                'All videos from the Hugging Face Course: hf.co/course. Transformers, NLP va Machine Learning bo''yicha mukammal video darsliklar to''plami.',
                'https://pub-5deb0ec8de0b43cf878f565588c0d10f.r2.dev/images/9245186d-a9a9-47cd-a873-55cacb045b48.jpg',
                'Tutorial',
                3, 2, 'B2', %s,
                0, true, CURRENT_TIMESTAMP
            ) RETURNING "Id";
        """, (len(hf_media_ids),))
        hf_playlist_id = cur.fetchone()[0]

    # Re-link PlaylistItems
    cur.execute("DELETE FROM \"PlaylistItems\" WHERE \"PlaylistId\" = %s;", (hf_playlist_id,))
    for order, mid in enumerate(hf_media_ids, 1):
        cur.execute("""
            INSERT INTO "PlaylistItems" ("PlaylistId", "MediaId", "OrderIndex", "CreatedAt")
            VALUES (%s, %s, %s, CURRENT_TIMESTAMP);
        """, (hf_playlist_id, mid, order))
    print(f"  Linked {len(hf_media_ids)} episodes to Hugging Face Course Playlist (Id {hf_playlist_id})")

    conn.commit()
    cur.close()
    conn.close()
    print("\n✅ MUVAFFAQIYATLI YAKUNLANDI!")

if __name__ == '__main__':
    run()
