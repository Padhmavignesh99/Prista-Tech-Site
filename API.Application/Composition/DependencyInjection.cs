using Microsoft.Extensions.DependencyInjection;

namespace API.Application.Composition;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        // Keep a dedicated application composition root for clean architecture growth.
        return services;
    }
}
