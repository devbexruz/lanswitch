using System.Collections.Generic;

namespace Lanswitch.Domain.Entities;

public class CustomVocabularyCollection : BaseEntity
{
    public long TeacherId { get; set; }
    public string Title { get; set; } = null!;
    public string? Description { get; set; }
    public long LanguageId { get; set; } = 2; // 2 = English, 3 = Russian
    
    // "AllStudents" (ustozning barcha o'quvchilari) or "Group" (faqat tanlangan guruh)
    public string TargetScope { get; set; } = "AllStudents";
    public long? TargetGroupId { get; set; }
    
    public int WordsCount { get; set; } = 0;

    [System.Text.Json.Serialization.JsonIgnore]
    public virtual User Teacher { get; set; } = null!;

    [System.Text.Json.Serialization.JsonIgnore]
    public virtual TelegramGroup? TargetGroup { get; set; }

    [System.Text.Json.Serialization.JsonIgnore]
    public virtual ICollection<CustomVocabularyWord> Words { get; set; } = new List<CustomVocabularyWord>();
}
