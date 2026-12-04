import ExpoModulesCore
#if canImport(FoundationModels)
import FoundationModels
#endif

/*
 NewFuture Reflections on Apple's on-device foundation model (the model
 behind Apple Intelligence). Everything here runs on the iPhone: no prompt,
 reply or conversation leaves the device, and nothing is written to disk.
 Sessions live in memory only and are dropped when JavaScript ends them or
 the app closes.

 JavaScript decides what to say and enforces the therapeutic safety rules
 (src/lib/reflections/). This module only reports availability, holds the
 model sessions and turns Apple's errors into stable codes.
 */

/// Open model sessions, keyed by an id that JavaScript chooses. An actor, so
/// the JS-facing closures can share it without capturing the module.
actor ReflectionsSessions {
  static let shared = ReflectionsSessions()
  private var sessions: [String: AnyObject] = [:]

  func get(_ id: String) -> AnyObject? { sessions[id] }
  func set(_ id: String, _ session: AnyObject) { sessions[id] = session }
  func remove(_ id: String) { sessions.removeValue(forKey: id) }
  func removeAll() { sessions.removeAll() }
}

private func reflectionsError(_ code: String, _ message: String) -> Exception {
  return Exception(name: "ReflectionsModelError", description: message, code: code)
}

private func unavailableError() -> Exception {
  return reflectionsError("ERR_MODEL_UNAVAILABLE", "Apple's on-device model is not available on this iPhone.")
}

#if canImport(FoundationModels)
@available(iOS 26.0, *)
private func mapGenerationError(_ error: LanguageModelSession.GenerationError) -> Exception {
  switch error {
  case .guardrailViolation:
    return reflectionsError("ERR_GUARDRAIL", "Apple's safety guardrails stopped this response.")
  case .exceededContextWindowSize:
    return reflectionsError("ERR_CONTEXT_FULL", "The conversation is longer than the model can hold.")
  case .unsupportedLanguageOrLocale:
    return reflectionsError("ERR_LANGUAGE", "The model does not support this language.")
  case .assetsUnavailable:
    return reflectionsError("ERR_MODEL_UNAVAILABLE", "The model is not ready on this iPhone.")
  case .rateLimited:
    return reflectionsError("ERR_BUSY", "The model is busy. Try again in a moment.")
  default:
    return reflectionsError("ERR_GENERATION", "The model could not respond.")
  }
}
#endif

public class ReflectionsModelModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ReflectionsModel")

    /// One of: available, deviceNotEligible, appleIntelligenceNotEnabled,
    /// modelNotReady, unavailable, unsupportedOS.
    Function("getAvailability") { () -> String in
      #if canImport(FoundationModels)
      if #available(iOS 26.0, *) {
        switch SystemLanguageModel.default.availability {
        case .available:
          return "available"
        case .unavailable(.deviceNotEligible):
          return "deviceNotEligible"
        case .unavailable(.appleIntelligenceNotEnabled):
          return "appleIntelligenceNotEnabled"
        case .unavailable(.modelNotReady):
          return "modelNotReady"
        case .unavailable(_):
          return "unavailable"
        @unknown default:
          return "unavailable"
        }
      }
      #endif
      return "unsupportedOS"
    }

    /// Opens a session with fixed instructions. Instructions come only from
    /// the app's own code and approved course content, never from what the
    /// person types.
    AsyncFunction("startSession") { (id: String, instructions: String) async throws in
      #if canImport(FoundationModels)
      if #available(iOS 26.0, *) {
        guard SystemLanguageModel.default.isAvailable else { throw unavailableError() }
        let session = LanguageModelSession(model: SystemLanguageModel.default, instructions: instructions)
        session.prewarm()
        await ReflectionsSessions.shared.set(id, session)
        return
      }
      #endif
      throw unavailableError()
    }

    /// Sends one message in a session and returns the whole reply.
    /// A temperature of 0 or below uses greedy sampling.
    AsyncFunction("respond") { (id: String, prompt: String, temperature: Double, maximumTokens: Int) async throws -> String in
      #if canImport(FoundationModels)
      if #available(iOS 26.0, *) {
        guard let session = await ReflectionsSessions.shared.get(id) as? LanguageModelSession else {
          throw reflectionsError("ERR_NO_SESSION", "This conversation has ended.")
        }
        if session.isResponding {
          throw reflectionsError("ERR_BUSY", "Still replying to the last message.")
        }
        let options = temperature <= 0
          ? GenerationOptions(sampling: .greedy, maximumResponseTokens: maximumTokens)
          : GenerationOptions(temperature: temperature, maximumResponseTokens: maximumTokens)
        do {
          let response = try await session.respond(to: prompt, options: options)
          return response.content
        } catch let error as LanguageModelSession.GenerationError {
          throw mapGenerationError(error)
        }
      }
      #endif
      throw unavailableError()
    }

    AsyncFunction("endSession") { (id: String) async in
      await ReflectionsSessions.shared.remove(id)
    }

    AsyncFunction("endAllSessions") { () async in
      await ReflectionsSessions.shared.removeAll()
    }
  }
}
