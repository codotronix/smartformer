We have been asked to build an MVP project on **AI assisted form and workflow builder**

Here is my initial thoughts and idea. Please go thru it and then help me understand more on the topic if required, and then improve the product idea and make it the best. The experience should feel professional grade and not feel incomplete.

# SmartFormer

**SmartFormer** is an AI assisted form and workflow builder web application.

# Initial Idea

A user logs in. He see these links / buttons -

- Create Form and Workflow
- Public Forms (info: anyone can fill these)
- Private Forms (info: forms shared with you)
- My Forms (Forms created by me)
- Pending Actions (Actions pending with me)
- Workflow Status (Actions pending with others)

## Create Form and Workflow

When user clicks on `Create Form and Workflow`, the following example things happen,

- An agentic chat window opens, the agent (Smarty) greets him, and asks what type of form he wants to create
- The user describes in plain english what type of form he wants to create, e.g. say something like, I want to create a form for the admission application of my school. The name of my school is ABC International. This should be a public form, anyone willing should be able to search and fill the form. etc.
- The agent will listen and may ask any followup question (once or twice) to understand the requirement (better to ask minimal question because the user can think better once the agent shows it a version of the form)

- Then the agent will create a Form JSON (thru structured output), which the application will render as a preview side by side to the chat. The agent will explain the form in simple english and very briefly (none cares to read long essays), along with the validations it has put.

- We need to create a typescript interface for the frontend and the pydantic structure for the backend to have this one all-in-all very flexible json schema to render any kind of form, e.g. from the top of my mind to give you a rough idea:

```Typescript

interface SmartForm {
    id: string
    pages: SmartFormPage[] // array of SmartForm IDs for multi page forms
    workflow: SmartWorkflowStep[]
    status: 'draft' | 'published'
    privacy: 'public' | 'private'
    allowedUsers: string[]  // list of emails for private form, else empty
}

// a single page form
interface SmartFormPage {
    id: string
    name: string
    title: string
    subtitle: string
    fields: SmartFormField[]
}

// fields inside a form
interface SmartFormField {
    id: string
    label: string
    input: 'text' | 'textarea' | 'number' | 'radio' | 'checkbox' | 'select'
    placeholder?: string
    validate: string // a regex to check the value
    // we can have more validation fields like min-max etc.
    // more things here
}

interface SmartWorkflowStep {
    id: string
    approver: string // an userId of this app
    conditions: string // whether this workflow-step is applicable for an instance of form only iff condition e.g. "formIdParentsSalary > 100,000 && formIdDob >= 2022.12.20 &&  formIdDob <= 2026.12.30" is met (Need your help to plan/expand/execute it)
}

```

- Since now the app is showing the chat and the form preview side by side, the user can play with the form and ask the AI in chat to modify the form e.g. "please break the single name field to firstname and lastname". The agent can create the new json in the backend and then frontend can re-apply/re-render the same to the form

- The initial validation regex must be set by the AI `Smarty` and explained to the user.

- Once the user is happy with the user, he will have 2 options / buttons
  - create-workflow
  - publish-without-workflow

- If the user wants to create a workflow for this form, the agent will ask relevent questions and create the workflow (take an idea from the typescript interface `SmartForm` above)

- After workflow, when the user wants to publish the form, there will be option to make it public or private. If selected private, the it will ask the emails of the users who will have access to this form. Once those users log in, they will see this form in their "Private Forms" tab

- Throughout the form / workflow creation process there will be a button `save-draft` which will save the json as a draft state.

## Tech Stack

Since this a capstone project, here is the basic tech-stack I am thinking

- frontend: react, typescript, vite, tailwind
- backend: python, fastapi
- agentic ai: langchain / langgraph, OpenAI chat completions api -> openrouter free model or OpenAI low cost models api,
- db: sqlite
- for auth we can have userId / password combination

## Broad Implementation Steps

- 1st create the frontend, define the typescript and test with multiple static json forms to check if our app can create any type of form as long as it matches out `ts interface`
