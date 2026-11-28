using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.RegularExpressions;
using Lanswitch.Application.Interfaces;
using Lanswitch.Domain.Entities;

namespace Lanswitch.Application.Services;

public class SubtitleParserService : ISubtitleParserService
{
    public List<Subtitle> ParseSrt(string srtContent, long mediaId)
    {
        return ParseSubtitles(srtContent, mediaId);
    }

    public List<Subtitle> ParseSubtitles(string content, long? mediaId)
    {
        var subtitles = new List<Subtitle>();

        if (string.IsNullOrWhiteSpace(content))
            return subtitles;

        var cleanContent = content;
        if (cleanContent.StartsWith("WEBVTT", StringComparison.OrdinalIgnoreCase))
        {
            var firstBlankLine = cleanContent.IndexOf("\n\n");
            if (firstBlankLine == -1) firstBlankLine = cleanContent.IndexOf("\r\n\r\n");
            if (firstBlankLine != -1)
            {
                cleanContent = cleanContent.Substring(firstBlankLine).Trim();
            }
        }

        var blocks = cleanContent.Split(new[] { "\r\n\r\n", "\n\n" }, StringSplitOptions.RemoveEmptyEntries);
        int autoIndex = 1;

        foreach (var block in blocks)
        {
            var lines = block.Split(new[] { "\r\n", "\n" }, StringSplitOptions.RemoveEmptyEntries);
            if (lines.Length == 0) continue;

            int timeLineIndex = -1;
            int cueIndex = autoIndex;

            if (Regex.IsMatch(lines[0], @"-->"))
            {
                timeLineIndex = 0;
            }
            else if (lines.Length > 1 && Regex.IsMatch(lines[1], @"-->"))
            {
                timeLineIndex = 1;
                if (int.TryParse(lines[0].Trim(), out var parsedIndex))
                {
                    cueIndex = parsedIndex;
                }
            }

            if (timeLineIndex != -1 && lines.Length > timeLineIndex + 1)
            {
                var timeLine = lines[timeLineIndex];
                var timeMatch = Regex.Match(timeLine, @"(?:(\d{2}:)?(\d{2}:\d{2}[,\.]\d{3}))\s*-->\s*(?:(\d{2}:)?(\d{2}:\d{2}[,\.]\d{3}))");
                if (timeMatch.Success)
                {
                    var startTimeStr = timeLine.Substring(0, timeLine.IndexOf("-->")).Trim();
                    var endTimePart = timeLine.Substring(timeLine.IndexOf("-->") + 3).Trim();
                    var endTimeStr = endTimePart.Split(' ')[0].Trim();

                    var startTime = ParseFlexibleTime(startTimeStr);
                    var endTime = ParseFlexibleTime(endTimeStr);

                    var textLines = lines.Skip(timeLineIndex + 1);
                    var text = string.Join(" ", textLines).Trim();
                    text = Regex.Replace(text, "<.*?>", string.Empty).Trim();

                    if (!string.IsNullOrWhiteSpace(text))
                    {
                        subtitles.Add(new Subtitle
                        {
                            MediaId = mediaId ?? 0,
                            Index = cueIndex,
                            StartTime = startTime,
                            EndTime = endTime,
                            Text = text
                        });
                        autoIndex++;
                    }
                }
            }
        }

        return subtitles;
    }

    public List<string> ExtractUniqueWords(List<Subtitle> subtitles)
    {
        var allText = string.Join(" ", subtitles.Select(s => s.Text));
        var matches = Regex.Matches(allText.ToLowerInvariant(), @"\b[a-zA-Zа-яА-ЯёЁ']+\b");

        return matches
            .Select(m => m.Value)
            .Where(w => w.Length > 1)
            .Distinct()
            .ToList();
    }

    private TimeSpan ParseFlexibleTime(string timeString)
    {
        var cleanTime = timeString.Replace(',', '.').Trim();
        var parts = cleanTime.Split(':');
        if (parts.Length == 2)
        {
            cleanTime = "00:" + cleanTime;
        }
        if (TimeSpan.TryParse(cleanTime, out var ts))
        {
            return ts;
        }
        return TimeSpan.Zero;
    }
}
