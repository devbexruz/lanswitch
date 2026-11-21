namespace Lanswitch.Domain.Entities;

public class CustomVocabularyWord : BaseEntity
{
    public long CollectionId { get; set; }
    public string Word { get; set; } = null!;
    public string TranslationUz { get; set; } = null!;
    public string? Ipa { get; set; }
    public string? PartOfSpeech { get; set; }
    public string? ExampleSentence { get; set; }

    [System.Text.Json.Serialization.JsonIgnore]
    public virtual CustomVocabularyCollection Collection { get; set; } = null!;
}
