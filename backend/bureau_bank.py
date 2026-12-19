"""Fixed English captions paired with locally spoken Bengali, never task data."""
import re
import unicodedata

# Keep the opening lines short enough to fit their in-world animation.
EVENTS = {
    'received': [('old_man', 'Letter in hand. Off to the Director!', 'চিঠি পেলাম। চলি, বড়সাহেবের ঘরে!')],
    'assigned': [('byakoron', 'Budho, research. Hijibijbij, plan. Udo, prepare the result. Kakkeshwar, check it!', 'বুধো খোঁজ নাও। হিজিবিজবিজ ছক কষো। উদো কাজ করো। কাক্কেশ্বর দেখে দাও!')],
    'tea': [('tea_seller', 'Hot tea, Nyara. Mind the steam!', 'গরম চা, ন্যাড়া। সাবধানে!')],
    'chaos': [('udo', 'My file! Give it back!', 'আমার ফাইল! ফেরত দে!'),
              ('budho', 'You threw it at me!', 'তুই আমার দিকে ছুড়েছিলি!'),
              ('hijibijbij', 'Duck! There goes the ink!', 'মাথা নামা! কালি উড়ছে!'),
              ('kakkeshwar', 'I’m billing all of you for this!', 'সবার খাতায় খরচটা লিখব!')],
    'result': [('byakoron', 'Your result is ready. The court fee is five play rupees.', 'ফল তৈরি। কোর্টের ফি পাঁচ নকল টাকা।')],
    'paid': [('byakoron', 'Paid in full. Your receipt is in the wardrobe.', 'টাকা পেলাম। রসিদ আলমারিতে।')],
}
# A greeting and an everyday reply for each character available for conversation.
CHAT = {
    'byakoron': [('Come in, Nyara. I’m all ears.', 'এসো ন্যাড়া, বলো।'),
                  ('Quite well. Both horns accounted for.', 'বেশ আছি। দুটো শিংই আছে।')],
    'udo': [('Psst, Nyara. Over here!', 'এই ন্যাড়া, এদিকে!'),
            ('Buried under files!', 'ফাইলের তলায় চাপা পড়েছি!')],
    'budho': [('Nyara! Any news?', 'ন্যাড়া! কী খবর?'),
              ('Still looking for clues.', 'এখনও সূত্র খুঁজছি।')],
    'hijibijbij': [('Oh, Nyara! What a laugh!', 'ও ন্যাড়া, কী মজা!'),
                   ('Laughing myself silly!', 'হেসে কুটিপাটি!')],
    'kakkeshwar': [('One Nyara, present!', 'একজন ন্যাড়া, হাজির!'),
                   ('My accounts balance. I’m well.', 'হিসাব মিলেছে। ভালো আছি।')],
    'old_man': [('Good day, Nyara!', 'নমস্কার, ন্যাড়াবাবু!'),
                ('My beard’s still green!', 'দাড়ি এখনও সবুজ!')],
    'cat': [('Meow. There you are!', 'ম্যাও। এই যে তুমি!'),
            ('Sleepy. Ask me tomorrow.', 'ঘুম পাচ্ছে। কাল এসো।')],
    'visitor': [('Are you in the queue too?', 'আপনিও লাইনে?'),
                ('Still waiting, alas.', 'আজও অপেক্ষায় আছি।')],
    'peon': [('Make way for the mail!', 'ডাক এসেছে, পথ দিন!'),
             ('Running up and down the stairs!', 'সিঁড়ি ভেঙেই দিন গেল!')],
    'clerk': [('Ah, another form?', 'আবার একটা ফর্ম?'),
              ('Out of ink again.', 'আবার কালি ফুরিয়েছে।')],
    'archivist': [('Welcome to Records.', 'মহাফেজখানায় স্বাগতম।'),
                  ('A little dusty, that’s all.', 'একটু ধুলো লেগেছে, এই যা।')],
    'archive_assistant': [('Which year do you need?', 'কোন সালের নথি চাই?'),
                          ('Busy sorting the registers.', 'খাতা গোছাচ্ছি।')],
    'brahmadaitya': [('Speak, Nyara.', 'বলো, ন্যাড়া।'),
                     ('At peace, for now.', 'আপাতত শান্তিতে আছি।')],
    'mecho_bhoot': [('Smell that fish?', 'মাছের গন্ধ পাচ্ছ?'),
                    ('Hungry for hilsa!', 'ইলিশ খেতে ইচ্ছে করছে!')],
    'owl': [('Order in court!', 'আদালতে নীরবতা!'),
            ('Wide awake, of course.', 'চোখ খোলাই আছে।')],
    'tea_seller': [('A cup of tea?', 'চা চলবে?'),
                   ('The kettle’s singing!', 'কেটলি গান গাইছে!')],
}
THANKS = {
    'byakoron': ('My pleasure, Nyara.', 'আনন্দ আমারই, ন্যাড়া।'),
    'udo': ('My pleasure!', 'বেশ তো!'),
    'budho': ('Glad to help.', 'কাজে লাগলেই খুশি।'),
    'hijibijbij': ('Hee hee, any time!', 'হি হি, আবার এসো।'),
    'kakkeshwar': ('One thank-you, duly entered.', 'একটা ধন্যবাদ জমা হল।'),
    'cat': ('A saucer of milk will do.', 'একটু দুধ দিলেই চলবে।'),
}
INTENTS = {
    'hello': {'','hi','hello','hey','hey there','hello there','good morning','good afternoon','good evening','namaskar','nomoskar','namaste','নমস্কার','হ্যালো','হাই'},
    'well': {'how are you','how are you doing','how is it going','how s it going','what s up','whats up','how do you do','kemon acho','kemon achen','ki khobor','কেমন আছ','কেমন আছেন','কী খবর','কি খবর'},
    'thanks': {'thanks','thank you','thanks a lot','thank you very much','many thanks','dhonnobad','ধন্যবাদ'},
    'bye': {'bye','goodbye','good bye','see you','see you later','বিদায়','আসি'},
}
NICKNAMES={'byakoron':['byakoron singh','director','byakaran singh'],'kakkeshwar':['kakkeshwar kuchkuche'],
           'old_man':['old man'],'peon':['gopal'],'visitor':['bimala'],'clerk':['niren'],'archivist':['haricharan'],
           'archive_assistant':['molina'],'tea_seller':['haripada'],'mecho_bhoot':['mechho bhoot']}


def intent(speaker, text):
    raw=unicodedata.normalize('NFC',text.casefold())
    words=' '.join(re.sub(r"[.,!?।’'…\-]+",' ',raw).split())
    if text.strip() and not words:return None
    if words:
        for name in [*NICKNAMES.get(speaker,[]),speaker.replace('_',' ')]:
            if words.endswith(' '+name):
                words=words[:-len(name)].strip()
                break
    return next((key for key,values in INTENTS.items() if words in values),None)


def lookup(scene,speaker,text):
    if scene!='chat':return EVENTS.get(scene)
    if speaker not in CHAT:return None
    key=intent(speaker,text)
    if key in ('hello','well'):
        entry=CHAT[speaker][0 if key=='hello' else 1]
    elif key=='thanks':
        entry=THANKS.get(speaker,('You’re welcome.', 'স্বাগতম।'))
    elif key=='bye':
        entry=('See you again, Nyara.', 'আবার দেখা হবে, ন্যাড়া।')
    else:return None
    return [(speaker,*entry)]
