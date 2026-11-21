using Lanswitch.Domain.Entities;
using Lanswitch.Domain.Interfaces;
using Microsoft.AspNetCore.Mvc;
using System.Threading.Tasks;
using System.Linq;

using Lanswitch.Api.Attributes;

namespace Lanswitch.Api.Controllers;

[Route("api/[controller]")]
[ApiController]
public class GrammarController : ControllerBase
{
    private readonly IGenericRepository<GrammarContext> _grammarRepository;

    public GrammarController(IGenericRepository<GrammarContext> grammarRepository)
    {
        _grammarRepository = grammarRepository;
    }

    [HttpGet]
    [Microsoft.AspNetCore.Authorization.AllowAnonymous]
    public async Task<IActionResult> GetAllGrammars([FromQuery] long? languageId = null)
    {
        var grammars = await _grammarRepository.GetAllAsync();
        if (languageId.HasValue)
        {
            if (languageId.Value == 3)
            {
                grammars = grammars.Where(g => g.LanguageId == 3);
            }
            else
            {
                grammars = grammars.Where(g => g.LanguageId == 2 || g.LanguageId == 1);
            }
        }
        return Ok(grammars.OrderBy(g => g.Id).ToList());
    }

    [HttpGet("{id}")]
    [Microsoft.AspNetCore.Authorization.AllowAnonymous]
    public async Task<IActionResult> GetGrammarById(long id)
    {
        var grammar = await _grammarRepository.GetByIdAsync(id);
        if (grammar == null) return NotFound("Grammar rule not found.");
        return Ok(grammar);
    }

    [HttpPost]
    [Microsoft.AspNetCore.Authorization.Authorize(Roles = "Admin")]
    public async Task<IActionResult> AddGrammar([FromBody] GrammarContext grammar)
    {
        if (grammar == null) return BadRequest("Grammar cannot be null");

        await _grammarRepository.AddAsync(grammar);
        return Ok(grammar);
    }

    [HttpPut("{id}")]
    [Microsoft.AspNetCore.Authorization.Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateGrammar(long id, [FromBody] GrammarContext grammar)
    {
        if (grammar == null) return BadRequest("Grammar cannot be null");

        var existing = await _grammarRepository.GetByIdAsync(id);
        if (existing == null) return NotFound("Grammar rule not found.");

        existing.Name = grammar.Name;
        existing.Description = grammar.Description;
        existing.Content = grammar.Content;
        existing.VideoUrl = grammar.VideoUrl;
        existing.LanguageId = grammar.LanguageId;

        _grammarRepository.Update(existing);
        return Ok(existing);
    }

    [HttpDelete("{id}")]
    [Microsoft.AspNetCore.Authorization.Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteGrammar(long id)
    {
        var existing = await _grammarRepository.GetByIdAsync(id);
        if (existing == null) return NotFound("Grammar rule not found.");

        _grammarRepository.Remove(existing);
        return NoContent();
    }
}
