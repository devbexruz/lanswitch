using Lanswitch.Application.Interfaces;
using Lanswitch.Application.Services;
using Lanswitch.Domain.Interfaces;
using Lanswitch.Infrastructure.Repositories;
using Lanswitch.Infrastructure.Services;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Lanswitch.Infrastructure;

public static class ServiceCollectionExtensions
{
    public static IServiceCollection AddLanswitchServices(this IServiceCollection services, IConfiguration configuration)
    {
        // ==== 1. Infrastructure Repositories ====
        services.AddScoped(typeof(IGenericRepository<>), typeof(GenericRepository<>));
        services.AddScoped<IUserRepository, UserRepository>();

        // ==== 2. Common & Application Layer Services (0 External DB/API coupling) ====
        services.AddMemoryCache();
        services.AddSingleton<IBotStateManager, BotStateManager>();
        services.AddScoped<ISubtitleParserService, SubtitleParserService>();
        services.AddScoped<IAuthAppService, AuthAppService>();
        services.AddScoped<IUserAppService, UserAppService>();

        // ==== 3. Atomic Infrastructure Services (Cloudflare R2, Gemini AI, FFmpeg, MTProto) ====
        services.AddScoped<ICloudStorageService, CloudStorageService>();
        services.AddScoped<IFileStorageService, LocalFileStorageService>();
        services.AddScoped<IVideoProcessor, VideoProcessor>();
        Deepgram.Library.Initialize();
        services.AddScoped<IDeepgramService, DeepgramService>();
        services.AddHttpClient<IGeminiAiService, GeminiAiService>();
        services.AddHttpClient<IWhisperLocalService, WhisperLocalService>();
        services.AddScoped<IMTProtoClient, MTProtoClientService>();

        // ==== 4. Lanswitch 2.0 YouTube-Style Core Services & Background Embedding Queue ====
        services.AddScoped<IUploadQuotaService, UploadQuotaService>();
        services.AddScoped<IPopularityScoringService, PopularityScoringService>();
        services.AddScoped<IHybridSearchService, HybridSearchService>();
        services.AddScoped<ITelegramBotAppService, TelegramBotAppService>();
        services.AddScoped<IYouTubeIntegrationService, YouTubeIntegrationService>();

        return services;
    }
}
