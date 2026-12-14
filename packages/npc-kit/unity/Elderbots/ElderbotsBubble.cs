// A speech bubble over a character (Unity). Put it on a child object above the
// character's head with a TextMesh, and point `npc` at the ElderbotsNpc.
using UnityEngine;

namespace Elderbots
{
    [RequireComponent(typeof(TextMesh))]
    public class ElderbotsBubble : MonoBehaviour
    {
        public ElderbotsNpc npc;
        [Tooltip("Seconds the reply stays up. 0 keeps it up.")]
        public float holdSeconds = 6f;
        [Tooltip("Wrap lines at about this many characters.")]
        public int lineLength = 32;

        TextMesh mesh;
        float timer;

        void Awake()
        {
            mesh = GetComponent<TextMesh>();
            mesh.text = "";
            if (npc != null) npc.onReply.AddListener(Show);
        }

        public void Show(string text)
        {
            mesh.text = Wrap(text);
            timer = text == "..." ? 0f : holdSeconds;
        }

        void LateUpdate()
        {
            var cam = Camera.main;
            if (cam != null) transform.rotation = Quaternion.LookRotation(transform.position - cam.transform.position);
            if (timer > 0f)
            {
                timer -= Time.deltaTime;
                if (timer <= 0f) mesh.text = "";
            }
        }

        string Wrap(string text)
        {
            var words = text.Split(' ');
            var sb = new System.Text.StringBuilder();
            int col = 0;
            foreach (var w in words)
            {
                if (col > 0 && col + w.Length + 1 > lineLength) { sb.Append('\n'); col = 0; }
                else if (col > 0) { sb.Append(' '); col++; }
                sb.Append(w);
                col += w.Length;
            }
            return sb.ToString();
        }
    }
}
