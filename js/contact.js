/* The contact form, on contact.html and at the end of index.html. "Send it!" sends the answers through Web3Forms, which emails
   them to Vishal; the site itself has no server. KEY is made at web3forms.com with the address that should receive the messages;
   it is meant to be public. While KEY is empty, the form opens the visitor's own email app instead. */
(() => {
  const KEY = "";                                              // paste the access key between the quotes
  const TIMEOUT = 15000;                                       // milliseconds before sending counts as failed
  const form = document.querySelector(".contact-page form"), message = form.querySelector("textarea"), after = form.querySelector(".after");
  const to = form.getAttribute("action");                      // mailto:address

  // the message box grows with its text
  const grow = () => { message.style.height = "auto"; message.style.height = message.scrollHeight + "px"; };
  message.addEventListener("input", grow);
  addEventListener("resize", grow);
  document.fonts.ready.then(grow);

  // spaces alone are not an answer
  const needed = [...form.querySelectorAll("[required]")];
  const check = field => field.setCustomValidity(field.value && !field.value.trim() ? "Please fill in this field." : "");
  needed.forEach(field => field.addEventListener("input", () => check(field)));

  // a box that people never see; programs that send spam tick it
  const trap = document.createElement("input");
  trap.type = "checkbox"; trap.name = "botcheck"; trap.tabIndex = -1; trap.hidden = true; trap.style.display = "none";
  form.append(trap);

  const get = name => form.elements[name].value.trim(), label = form.querySelector(".btn span"), send = label.textContent;
  const say = html => { after.innerHTML = html; after.scrollIntoView({ block: "nearest" }); };
  const subject = () => `Message from ${get("Name")}`;
  function mailLink() {                                        // the same message, for the visitor's own email app
    const about = ["Name", "Email", "Organization", "Services"].filter(get).map(name => `${name}: ${get(name)}`);
    const text = [get("Message"), "", ...about].join("\n").replace(/\r?\n/g, "\r\n");
    return `${to}?subject=${encodeURIComponent(subject())}&body=${encodeURIComponent(text)}`;
  }
  let busy = false;
  form.addEventListener("submit", async e => {                 // only runs once the needed answers are there
    e.preventDefault();
    if (busy) return;
    if (!KEY) {
      const link = document.createElement("a");
      link.href = mailLink(); link.click();
      say(`Your email app should open with your message ready. Press send there. If nothing opens, write to <a href="${to}">${to.replace("mailto:", "")}</a>.`);
      return;
    }
    busy = true; label.textContent = "Sending…"; after.textContent = "";
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), TIMEOUT);
    try {
      const answers = { name: get("Name"), email: get("Email"), message: get("Message") };      // email: a reply goes to the visitor
      if (get("Organization")) answers.organization = get("Organization");
      if (get("Services")) answers.services = get("Services");
      const reply = await fetch("https://api.web3forms.com/submit", { method: "POST", signal: stop.signal, headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ access_key: KEY, subject: subject(), from_name: "Portfolio", botcheck: trap.checked, ...answers }) });
      if (!reply.ok || !(await reply.json()).success) throw new Error("not sent");
      form.reset(); grow();
      say("Thank you. Your message has been sent. I will reply by email.");
    } catch {
      say(`Your message could not be sent. Your answers are still here: select “${send}” to try again, or <a>open the message in your email app</a>.`);
      after.querySelector("a").href = mailLink();
    } finally { clearTimeout(timer); busy = false; label.textContent = send; }
  });
})();
