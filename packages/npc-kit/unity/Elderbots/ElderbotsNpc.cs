// An NPC that talks with an Elderbots brain (Unity 2021.3 or newer).
//
// Start the Elderbots NPC server on the same machine first:
//   node packages/npc-kit/server/server.js
// Then add this component to a character, pick a bot, and call Say().
//
//   var npc = GetComponent<ElderbotsNpc>();
//   npc.onReply.AddListener(text => bubble.text = text);
//   npc.Greet();
//   npc.Say("How far?");
using System;
using System.Collections;
using System.Collections.Generic;
using System.Text;
using UnityEngine;
using UnityEngine.Events;
using UnityEngine.Networking;

namespace Elderbots
{
    [Serializable] public class ReplyEvent : UnityEvent<string> { }

    [Serializable]
    public class Mood
    {
        public float fear, anger, mistrust, hurt;
    }

    [Serializable]
    class ChatRequest
    {
        public string bot;
        public string session;
        public string text;
    }

    [Serializable]
    class ChatResponse
    {
        public string session;
        public string reply;
        public string spoken;
        public Mood mood;
        public string error;
    }

    public class ElderbotsNpc : MonoBehaviour
    {
        [Tooltip("Bot id from GET /bots: elizaEn, elizaNaija, parryEn, parryNaija, racterEn, racterNaija, sbaitsoEn, sbaitsoNaija, aliceEn, aliceNaija, jabberEn, jabberNaija")]
        public string bot = "elizaNaija";
        public string serverUrl = "http://127.0.0.1:7701";
        [Tooltip("One session per NPC. Empty uses this object's instance id.")]
        public string sessionId = "";
        [Tooltip("Show \"...\" for a moment before the reply, like someone typing.")]
        public bool typingDelay = true;
        public float charsPerSecond = 28f;

        [Tooltip("The reply to show. Receives \"...\" first when typingDelay is on.")]
        public ReplyEvent onReply = new ReplyEvent();
        [Tooltip("The line to read aloud with your text to speech. Dr. Sbaitso sets its own.")]
        public ReplyEvent onSpoken = new ReplyEvent();
        public ReplyEvent onError = new ReplyEvent();

        public string LastReply { get; private set; } = "";
        // PARRY and Pere: fear, anger, mistrust and hurt. Null for other bots.
        public Mood LastMood { get; private set; }

        readonly Queue<(string path, ChatRequest body)> queue = new Queue<(string, ChatRequest)>();
        bool busy;

        void Awake()
        {
            if (string.IsNullOrEmpty(sessionId)) sessionId = "unity-" + GetInstanceID();
        }

        public void Greet() => Send("/chat", new ChatRequest { bot = bot, session = sessionId, text = null });
        public void Say(string text) => Send("/chat", new ChatRequest { bot = bot, session = sessionId, text = text });
        public void ResetChat() => Send("/reset", new ChatRequest { bot = bot, session = sessionId });

        void Send(string path, ChatRequest body)
        {
            queue.Enqueue((path, body));
            if (!busy) StartCoroutine(Pump());
        }

        IEnumerator Pump()
        {
            busy = true;
            while (queue.Count > 0)
            {
                var (path, body) = queue.Dequeue();
                yield return StartCoroutine(Post(path, body));
            }
            busy = false;
        }

        static string Json(ChatRequest r)
        {
            // JsonUtility writes null strings as "", which would turn a greeting
            // into an empty message, so text is left out when it is null.
            var sb = new StringBuilder("{");
            sb.Append("\"bot\":").Append(Quote(r.bot)).Append(",\"session\":").Append(Quote(r.session));
            if (r.text != null) sb.Append(",\"text\":").Append(Quote(r.text));
            return sb.Append('}').ToString();
        }

        static string Quote(string s)
        {
            if (s == null) return "null";
            var sb = new StringBuilder("\"");
            foreach (var c in s)
            {
                switch (c)
                {
                    case '"': sb.Append("\\\""); break;
                    case '\\': sb.Append("\\\\"); break;
                    case '\n': sb.Append("\\n"); break;
                    case '\r': sb.Append("\\r"); break;
                    case '\t': sb.Append("\\t"); break;
                    default:
                        if (c < ' ') sb.Append("\\u").Append(((int)c).ToString("x4"));
                        else sb.Append(c);
                        break;
                }
            }
            return sb.Append('"').ToString();
        }

        IEnumerator Post(string path, ChatRequest body)
        {
            using (var req = new UnityWebRequest(serverUrl + path, "POST"))
            {
                req.uploadHandler = new UploadHandlerRaw(Encoding.UTF8.GetBytes(Json(body)));
                req.downloadHandler = new DownloadHandlerBuffer();
                req.SetRequestHeader("Content-Type", "application/json");
                yield return req.SendWebRequest();

                ChatResponse res = null;
                try { res = JsonUtility.FromJson<ChatResponse>(req.downloadHandler.text); } catch (Exception) { }
                if (req.result != UnityWebRequest.Result.Success || res == null || !string.IsNullOrEmpty(res.error))
                {
                    onError.Invoke(res != null && !string.IsNullOrEmpty(res.error) ? res.error : $"Could not reach the Elderbots server at {serverUrl}: {req.error}");
                    yield break;
                }

                var text = res.reply ?? "";
                LastReply = text;
                LastMood = res.mood != null && (res.mood.fear + res.mood.anger + res.mood.mistrust + res.mood.hurt) > 0 ? res.mood : null;
                if (typingDelay && text.Length > 0)
                {
                    onReply.Invoke("...");
                    yield return new WaitForSeconds(Mathf.Clamp(text.Length / charsPerSecond, 0.4f, 3.5f));
                }
                onReply.Invoke(text);
                if (text.Length > 0) onSpoken.Invoke(string.IsNullOrEmpty(res.spoken) ? text : res.spoken);
            }
        }
    }
}
