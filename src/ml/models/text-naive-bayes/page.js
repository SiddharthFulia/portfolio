const t = String.raw;

export default {
  slug: 'text-naive-bayes',
  title: 'Naive Bayes for text',
  also: ['Multinomial naive Bayes', 'Bernoulli naive Bayes', 'Bayesian spam filter'],
  family: 'chance',
  level: 1,
  about: 'Counts words in two piles, such as spam and usual, and asks which pile a new message fits better.',
  idea: [
    'Put all messages you already know on two piles, spam and usual. Cut them into words and count how often each word stands in each pile. That is all the learning there is.',
    'Now a new message arrives. “Prize” is frequent in the spam pile and rare in the other, so it pushes towards spam. “Monday” pushes the other way. Each word gives one push, the pushes are added up, and the sum decides.',
    'The model is called naive because it takes the words as if each were drawn from its pile on its own. Order and grammar are lost: “the prize is not free” and “free, is not the prize” are the same to it.',
  ],
  phases: [
    { id: 'start', title: 'Two empty piles', say: 'The list of known words is there, but nothing has been counted. Every word is equally likely in every class.', eq: ['objective'] },
    { id: 'read', title: 'Read the messages', say: 'Message after message goes to the pile of its class and raises the counts of its words. A word that is not on the list is passed over.', eq: ['count', 'present', 'prior'] },
    { id: 'smooth', title: 'Smooth the counts', say: 'A word that never stood in a pile would get the chance 0, and one such word would rule out the class for good. So every word gets a few imagined sightings in every class.', eq: ['smooth', 'smoothB'] },
    { id: 'weigh', title: 'Weigh the words', say: 'Divide the chance of a word in one class by its chance in the other and take the logarithm. Above zero the word speaks for the first, below zero for the second.', eq: ['push', 'pushB'] },
    { id: 'ask', title: 'Ask about a message', say: 'One message is read word by word. The sum starts with the shares of the classes and moves with every word. The bars show the chances at this moment.', eq: ['rule', 'ruleB', 'bayes'] },
    { id: 'done', title: 'Done', say: 'The model is a list of words with one number for each class. The messages themselves are not kept.', eq: ['objective', 'objectiveB'] },
  ],
  math: [
    { id: 'bayes', title: 'The rule of Bayes', tex: t`P(c \mid x) = \frac{\pi_c\, P(x \mid c)}{\sum_{k} \pi_k\, P(x \mid k)}`, say: 'What we want is the chance of a class when the message is known. What we can count is the chance of the words when the class is known. This rule turns one into the other.', signs: [[t`P(c \mid x)`, 'chance of class c for this message'], [t`\pi_c`, 'share of class c among all messages'], [t`P(x \mid c)`, 'chance that class c writes such a message']] },
    { id: 'prior', title: 'The share of a class', tex: t`\pi_c = \frac{n_c}{n}`, say: 'In the run of this page 128 of the 205 messages are usual and 77 are spam, so spam starts with 0.376.', signs: [['n_c', 'messages of class c so far'], ['n', 'number of messages']] },
    { id: 'count', title: 'Counting, every time it occurs', tex: t`N_{cw} = \sum_{i:\, y_i = c} x_{iw}, \qquad N_c = \sum_{w=1}^{d} N_{cw}`, say: 'The first way counts each occurrence. A word that stands twice in a message counts twice.', signs: [['x_{iw}', 'how often word w stands in message i'], ['N_{cw}', 'how often word w stands in class c'], ['N_c', 'all words of class c together'], ['d', 'number of words on the list'], ['y_i', 'class of message i']] },
    { id: 'present', title: 'Counting, there or not', tex: t`b_{iw} = \begin{cases} 1 & x_{iw} > 0 \\ 0 & \text{otherwise} \end{cases}, \qquad N_{cw} = \sum_{i:\, y_i = c} b_{iw}`, say: 'The second way only asks in how many messages of the class a word stands.', signs: [['b_{iw}', '1 if word w stands in message i']] },
    { id: 'smooth', title: 'Chance of a word, every time it occurs', tex: t`\theta_{cw} = \frac{N_{cw} + \alpha}{N_c + \alpha d}`, say: 'With α = 1 each word counts as seen once more than it was. The chances of all words in a class add up to 1.', signs: [[t`\theta_{cw}`, 'chance that the next word of class c is w'], [t`\alpha`, 'smoothing, imagined sightings of each word']] },
    { id: 'smoothB', title: 'Chance of a word, there or not', tex: t`p_{cw} = \frac{N_{cw} + \alpha}{n_c + 2\alpha}`, say: 'Each word has its own question with two answers, yes and no. Both get α imagined messages, hence the 2.', signs: [['p_{cw}', 'chance that a message of class c contains w']] },
    { id: 'push', title: 'The push of a word', tex: t`r_w = \log \frac{\theta_{1w}}{\theta_{0w}}`, say: 'In the run of this page “link” pushes hardest towards spam with 2.31, “on” hardest towards usual with −2.41. With more than two classes the run compares the class that has the word most with the mean of the others.', signs: [['r_w', 'push of word w, above 0 towards the second class']] },
    { id: 'pushB', title: 'The push, there or not', tex: t`r_w = \log \frac{p_{1w}\,(1 - p_{0w})}{p_{0w}\,(1 - p_{1w})}`, say: 'A missing word has a say too. This is the difference between having the word and not having it.' },
    { id: 'rule', title: 'The answer, every time it occurs', tex: t`\log P(c \mid x) = \log \pi_c + \sum_{w=1}^{d} x_w \log \theta_{cw} + \text{const}`, say: 'A sum with one weight for each word. So the border is straight, as in logistic regression, only the weights are counted and not searched for.', signs: [['x_w', 'how often word w stands in the new message']] },
    { id: 'ruleB', title: 'The answer, there or not', tex: t`\begin{gathered} \log P(c \mid x) = \log \pi_c \\[4pt] {} + \sum_{w=1}^{d} \left[ b_w \log p_{cw} + (1 - b_w) \log (1 - p_{cw}) \right] + \text{const} \end{gathered}`, say: 'The second part belongs to the words that are missing. Short messages lack nearly everything, and that alone moves the sum before the first word is read.', signs: [['b_w', '1 if word w stands in the new message']] },
    { id: 'objective', title: 'What is made small', tex: t`\begin{gathered} J = -\frac{1}{n} \Big[ \sum_{i=1}^{n} \Big( \log \pi_{y_i} + \sum_{w} x_{iw} \log \theta_{y_i w} \Big) \\[4pt] {} + \alpha \sum_{c} \sum_{w} \log \theta_{cw} \Big] \end{gathered}`, say: 'The surprise over all messages, and a part that keeps every chance away from 0. The number of orders in which the words could stand is left out, because it does not depend on the class.', signs: [['J', 'mean surprise with smoothing, in natural logarithms']] },
    { id: 'objectiveB', title: 'The same, there or not', tex: t`\begin{gathered} J = -\frac{1}{n} \Big[ \sum_{i=1}^{n} \Big( \log \pi_{y_i} + \sum_{w} \log p_{y_i w}^{\,b_{iw}} (1 - p_{y_i w})^{1 - b_{iw}} \Big) \\[4pt] {} + \alpha \sum_{c, w} \log p_{cw} (1 - p_{cw}) \Big] \end{gathered}`, say: 'One coin for each word and class. The smoothing counts for both sides of the coin.' },
  ],
  derive: [
    { tex: t`\begin{gathered} P(c, x) = P(c)\, P(x \mid c) = P(x)\, P(c \mid x) \\[4pt] \Longrightarrow\; P(c \mid x) = \frac{P(c)\, P(x \mid c)}{\sum_k P(k)\, P(x \mid k)} \end{gathered}`, say: 'The chance that class and message come together can be written in two ways. Divide by P(x), which is the sum over all classes. That is the rule of Bayes.' },
    { tex: t`P(x \mid c) = \frac{(\sum_w x_w)!}{\prod_w x_w!} \prod_{w=1}^{d} \theta_{cw}^{x_w}`, say: 'The naive step: each word is drawn from the same bag, without looking at the words around it. The fraction counts the possible orders. It is the same for all classes and falls out of the comparison.' },
    { tex: t`J = -\frac{1}{n} \sum_{c} \left[ n_c \log \pi_c + \sum_{w} (N_{cw} + \alpha) \log \theta_{cw} \right]`, say: 'Put it into the surprise and sort by class. The messages appear only through their counts, so counting is enough.' },
    { tex: t`\frac{\partial J}{\partial \theta_{cw}} = -\frac{N_{cw} + \alpha}{n\, \theta_{cw}}`, say: 'The slope never becomes zero. Each chance would like to grow, but together they must stay at 1.' },
    { tex: t`\begin{gathered} \frac{\partial}{\partial \theta_{cw}} \Big[ J + \lambda_c \Big( \sum_{v} \theta_{cv} - 1 \Big) \Big] \\[10pt] {} = -\frac{N_{cw} + \alpha}{n\, \theta_{cw}} + \lambda_c = 0 \end{gathered}`, say: 'A multiplier λ for each class takes care of this condition. At the best place all slopes of a class are equal: no word can gain by taking chance from another.' },
    { tex: t`\begin{gathered} \theta_{cw} = \frac{N_{cw} + \alpha}{n\,\lambda_c}, \quad \sum_w \theta_{cw} = 1 \\[10pt] \Longrightarrow\; n\,\lambda_c = N_c + \alpha d, \quad \theta_{cw} = \frac{N_{cw} + \alpha}{N_c + \alpha d} \end{gathered}`, say: 'Add up over all words to find λ. What comes out is counting and dividing, with the imagined sightings inside.' },
    { tex: t`\frac{\partial^2 J}{\partial \theta_{cw}^2} = \frac{N_{cw} + \alpha}{n\, \theta_{cw}^2} > 0`, say: 'The second derivatives are positive and the mixed ones are zero, so J is a bowl and this is its lowest point.' },
    { tex: t`\begin{gathered} \frac{\partial J}{\partial p_{cw}} = -\frac{1}{n} \left[ \frac{N_{cw} + \alpha}{p_{cw}} - \frac{n_c - N_{cw} + \alpha}{1 - p_{cw}} \right] = 0 \\[10pt] \Longrightarrow\; p_{cw} = \frac{N_{cw} + \alpha}{n_c + 2\alpha} \end{gathered}`, say: 'The second way needs no condition, each word has its own coin. Set the slope to zero and solve.' },
    { tex: t`\begin{gathered} p(\theta_c) \propto \prod_w \theta_{cw}^{\alpha - 1} \\[4pt] \Longrightarrow\; \mathbb E[\theta_{cw} \mid \text{counts}] = \frac{N_{cw} + \alpha}{N_c + \alpha d} \end{gathered}`, say: 'Smoothing can also be read as a belief held before counting, a Dirichlet distribution. The mean of the belief after counting is the same number.' },
  ],
  flow: {
    tex: t`\begin{gathered} \frac{d\hat\theta}{dN} = \frac{p - \hat\theta}{N + \alpha d} \\[10pt] \Longrightarrow\; \hat\theta(N) = p + \left( \frac{1}{d} - p \right) \frac{\alpha d}{N + \alpha d} \end{gathered}`,
    say: 'The model follows no gradient. What is solved instead is the condition above, that all slopes of a class are equal, and one division does it. Still there is an equation for how a chance settles while the words come in. Every new word moves the estimate towards what it shows, with a weight of one in N + αd. On average over the words this is the equation in the first line. It starts at 1/d, where all words are alike, and forgets this start like 1/N. In the picture of one word the dashed line is this solution, and the real share shakes around it. For the second way N is the number of messages, d is 2, and the start is one half.',
    signs: [['N', 'words of this class read so far'], [t`\hat\theta`, 'estimate of the chance of one word, with smoothing'], ['p', 'its true chance in the class']],
    view: 'series',
  },
  ways: {
    multinomial: { say: 'Counts each word as often as it occurs. On the set of messages 91.3 % of new messages are right, with a log loss of 0.24 (means of 1,000 splits).', good: 'The usual choice for longer texts and long lists of words, and quick, because missing words cost nothing.', bad: 'A word that is repeated ten times pushes ten times, though the tenth says little new.' },
    bernoulli: { say: 'Only asks which words are there, and lets the missing ones speak too. On the same splits 92.2 % are right, with a log loss of 0.22.', good: 'Good for short messages, where a word seldom occurs twice.', bad: 'Much smoothing ruins it: every missing word then speaks against the class with fewer messages. With α = 3 it falls to 78 %.' },
  },
  cost: { train: t`O(nd)`, predict: t`O(kd)`, memory: t`O(kd)`, say: 'One pass over the table, and one count for each class and word. With 200,000 messages and 200 words the run takes about a third of a second here. Tables of words are mostly zeros, and only the others cost work.' },
  good: [
    'Learns in one pass, and new messages can be added at any time.',
    'Does well with few texts: with 205 messages to learn from it is right for 91 %, logistic regression on the same 300 splits for 87 to 90 %, depending on its penalty.',
    'Every decision can be explained word by word.',
    'Works with very long lists of words, since each word is handled alone.',
  ],
  bad: [
    'Order and grammar are lost, so “not” does not turn around the word behind it.',
    'Words that like to come together, such as “free” and “now”, count as two proofs, and in long texts that makes the model far too sure. In these short ones it hardly shows: of the answers above 0.99, 99.2 % are right.',
    'Words it has never met say nothing. When every word counts as often as it occurs, “W1n fr33 c4sh” gets 0.376 for spam, the share before reading, and “Win free cash” 0.992.',
  ],
  mistakes: [
    'Leaving out the smoothing. In 45 % of the new messages both classes lack at least one of the words, and without smoothing such a message gets the chance 0 everywhere.',
    'Making the list of words from all messages, also the held-out ones, as the ready table of this page does. In real work the list comes from the training part only.',
    'Keeping the shares of a collection that was put together by hand. In a real postbox spam may be far more or far less frequent.',
    'Giving columns with values below zero. A count cannot be negative, and here such values are taken as 0.',
    'Multiplying the chances in place of adding logarithms. With a few hundred words the product is too small for the computer and becomes 0.',
  ],
  code: {
    numpy: `import re
import numpy as np

spam = ['win a free phone now', 'claim your free prize now', 'cheap loans call now', 'you won cash claim it', 'free entry win cash prizes']
usual = ['are you free on friday', 'see you at lunch', 'call me when you are home', 'the meeting is at ten on monday', 'did you win the match', 'dinner at home on friday']
texts, y = spam + usual, np.array([1] * len(spam) + [0] * len(usual))

def words_of(text):
    return re.findall(r"[a-z']+", text.lower())

# Count: one row for each message, one column for each word
words = sorted({w for text in texts for w in words_of(text)})
place = {w: j for j, w in enumerate(words)}
X = np.zeros((len(texts), len(words)))
for i, text in enumerate(texts):
    for w in words_of(text):
        X[i, place[w]] += 1

# Learn: the share of each class and the smoothed chance of each word in it
alpha = 1.0
share = np.array([np.mean(y == c) for c in (0, 1)])
count = np.array([X[y == c].sum(axis=0) for c in (0, 1)])
chance = (count + alpha) / (count.sum(axis=1, keepdims=True) + alpha * len(words))
push = np.log(chance[1] / chance[0])
print('towards spam:', [(words[j], round(push[j], 2)) for j in np.argsort(-push)[:4]])

def judge(table):
    logs = np.log(share) + table @ np.log(chance).T
    logs -= logs.max(axis=1, keepdims=True)
    return np.exp(logs) / np.exp(logs).sum(axis=1, keepdims=True)

new = np.zeros((1, len(words)))
for w in words_of('Claim a free lunch now'):
    if w in place:
        new[0, place[w]] += 1
print('chance of spam:', judge(new)[0, 1].round(4))

answer = judge(X)`,
    library: `import numpy as np
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.naive_bayes import MultinomialNB

spam = ['win a free phone now', 'claim your free prize now', 'cheap loans call now', 'you won cash claim it', 'free entry win cash prizes']
usual = ['are you free on friday', 'see you at lunch', 'call me when you are home', 'the meeting is at ten on monday', 'did you win the match', 'dinner at home on friday']
texts, y = spam + usual, np.array([1] * len(spam) + [0] * len(usual))

counter = CountVectorizer(token_pattern=r"[a-zA-Z']+")
X = counter.fit_transform(texts).toarray()

model = MultinomialNB(alpha=1.0).fit(X, y)
push = model.feature_log_prob_[1] - model.feature_log_prob_[0]
words = counter.get_feature_names_out()
print('towards spam:', [(str(words[j]), round(float(push[j]), 2)) for j in np.argsort(-push)[:4]])
print('chance of spam:', model.predict_proba(counter.transform(['Claim a free lunch now']).toarray())[0, 1].round(4))

answer = model.predict_proba(X)`,
    way: 'multinomial',
    params: { alpha: 1 },
    gives: 'proba',
    same: 'exact',
    near: 1e-9,
  },
  stage: { sets: ['messages', 'digits'], set: 'messages', way: 'multinomial', views: ['tokens', 'bars', 'bars:chance', 'series', 'values'], params: {} },
  large: null,
  related: ['gaussian-naive-bayes', 'logistic-regression', 'word-embeddings', 'markov-chain', 'hidden-markov-model'],
  sources: [
    { title: 'A. McCallum, K. Nigam: A comparison of event models for naive Bayes text classification (1998)', url: 'https://cdn.aaai.org/Workshops/1998/WS-98-05/WS98-05-007.pdf' },
    { title: 'V. Metsis, I. Androutsopoulos, G. Paliouras: Spam filtering with naive Bayes, which naive Bayes? (2006)', url: 'https://www2.aueb.gr/users/ion/docs/ceas2006_paper.pdf' },
    { title: 'J. Rennie, L. Shih, J. Teevan, D. Karger: Tackling the poor assumptions of naive Bayes text classifiers (2003)', url: 'https://people.csail.mit.edu/jrennie/papers/icml03-nb.pdf' },
    { title: 'D. Jurafsky, J. Martin: Speech and language processing, naive Bayes and text classification', url: 'https://web.stanford.edu/~jurafsky/slp3/' },
    { title: 'scikit-learn: Naive Bayes', url: 'https://scikit-learn.org/stable/modules/naive_bayes.html' },
  ],
};
