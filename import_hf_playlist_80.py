import json
import secrets
import sys
import psycopg2

def generate_token():
    return secrets.token_hex(6)

def run():
    print("--- Loading 80 Hugging Face videos from JSON ---")
    with open("hf_80_videos.json", "r", encoding="utf-8") as f:
        videos = json.load(f)

    print(f"Total videos to process: {len(videos)}")

    conn = psycopg2.connect(dbname="lanswitchdb", user="postgres")
    cur = conn.cursor()

    # 1. Ensure Hugging Face Course Playlist exists
    cur.execute("SELECT \"Id\" FROM \"Playlists\" WHERE \"Title\" = 'Hugging Face Course' LIMIT 1;")
    row = cur.fetchone()
    if row:
        playlist_id = row[0]
        cur.execute("""
            UPDATE "Playlists"
            SET "Type" = 'Tutorial',
                "ItemsCount" = %s,
                "ThumbnailUrl" = 'https://pub-5deb0ec8de0b43cf878f565588c0d10f.r2.dev/images/9245186d-a9a9-47cd-a873-55cacb045b48.jpg',
                "Description" = 'All videos from the Hugging Face Course: hf.co/course. Transformers, NLP va Machine Learning bo''yicha mukammal video darsliklar to''plami.'
            WHERE "Id" = %s;
        """, (len(videos), playlist_id))
        print(f"Updated existing Playlist (Id {playlist_id}) with {len(videos)} items")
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
        """, (len(videos),))
        playlist_id = cur.fetchone()[0]
        print(f"Created new Playlist (Id {playlist_id}) with {len(videos)} items")

    # Clean existing items to re-insert in exact order
    cur.execute("DELETE FROM \"PlaylistItems\" WHERE \"PlaylistId\" = %s;", (playlist_id,))

    inserted_count = 0
    updated_count = 0

    for order, item in enumerate(videos, 1):
        yt_id = item["videoId"]
        raw_title = item.get("title", f"Hugging Face Course - {order}-qism").strip()
        dur_sec = int(item.get("durationSeconds", 0))
        dur_min = max(1, round(dur_sec / 60))
        thumb_url = item.get("thumbnailUrl", f"https://i.ytimg.com/vi/{yt_id}/hqdefault.jpg")
        video_url = f"https://www.youtube.com/watch?v={yt_id}"
        formatted_title = f"Hugging Face Course - {order}-qism: {raw_title}"

        # Check if media exists by YouTubeVideoId
        cur.execute("SELECT \"Id\", \"Title\", \"Token\" FROM \"Medias\" WHERE \"YouTubeVideoId\" = %s LIMIT 1;", (yt_id,))
        m_row = cur.fetchone()

        if m_row:
            media_id = m_row[0]
            existing_title = m_row[1]
            token = m_row[2]
            # Update title and duration if needed
            cur.execute("""
                UPDATE "Medias"
                SET "Title" = %s,
                    "DurationSeconds" = %s,
                    "DurationalMinutes" = %s,
                    "YouTubeChannelName" = 'Hugging Face',
                    "SourceType" = 'YouTube',
                    "Level" = 'B2',
                    "LanguageId" = 2,
                    "IsPublished" = true
                WHERE "Id" = %s;
            """, (formatted_title, dur_sec, dur_min, media_id))
            updated_count += 1
        else:
            token = generate_token()
            desc = f"Hugging Face Course: {raw_title}. Natural Language Processing, Transformers, and Machine Learning tutorial."
            cur.execute("""
                INSERT INTO "Medias" (
                    "Title", "Description", "SourceType", "CreatorUserId",
                    "YouTubeVideoId", "YouTubeChannelName",
                    "VideoUrl", "Level", "ThumbnailUrl", "DurationalMinutes",
                    "DurationSeconds", "IsFilm", "IsPublished", "LanguageId",
                    "CreatedAt", "ViewsCount", "PopularityScore", "TrendingScore",
                    "EmbeddingStatus", "Token"
                ) VALUES (
                    %s, %s, 'YouTube', NULL,
                    %s, 'Hugging Face',
                    %s, 'B2', %s, %s,
                    %s, false, true, 2,
                    CURRENT_TIMESTAMP, 0, 0, 0,
                    'Pending', %s
                ) RETURNING "Id";
            """, (formatted_title, desc, yt_id, video_url, thumb_url, dur_min, dur_sec, token))
            media_id = cur.fetchone()[0]
            inserted_count += 1

        # Link to PlaylistItems
        cur.execute("""
            INSERT INTO "PlaylistItems" ("PlaylistId", "MediaId", "OrderIndex", "CustomTitle", "CreatedAt")
            VALUES (%s, %s, %s, %s, CURRENT_TIMESTAMP);
        """, (playlist_id, media_id, order, formatted_title))

    conn.commit()
    cur.close()
    conn.close()

    print(f"\n🎉 Successfully synced Hugging Face Course Playlist (Id: {playlist_id})!")
    print(f"   Total episodes linked: {len(videos)}")
    print(f"   New Medias created: {inserted_count}")
    print(f"   Existing Medias updated: {updated_count}")

if __name__ == "__main__":
    run()
