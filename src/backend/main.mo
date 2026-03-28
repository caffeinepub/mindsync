import Map "mo:core/Map";
import Text "mo:core/Text";

actor {
  let sessions = Map.empty<Text, Text>();

  /// Sets the current text for a session.
  /// If the session does not exist, it will be created.
  public shared ({ caller }) func setSessionText(sessionId : Text, content : Text) : async () {
    sessions.add(sessionId, content);
  };

  /// Gets the current text for a session.
  /// Returns null if the session does not exist or has no text set.
  public query ({ caller }) func getSessionText(sessionId : Text) : async ?Text {
    sessions.get(sessionId);
  };

  /// Clears the text for a given session.
  /// Does nothing if the session does not exist.
  public shared ({ caller }) func clearSession(sessionId : Text) : async () {
    sessions.remove(sessionId);
  };
};
